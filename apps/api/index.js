const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const session = require('express-session');
const crypto = require('crypto');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID;
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET;
const LINKEDIN_REDIRECT_URI = process.env.LINKEDIN_REDIRECT_URI || `${process.env.BASE_URL || `http://localhost:${PORT}`}/api/auth/linkedin/callback`;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const AUTH_WITH_ANY_CREDENTIALS = !ADMIN_EMAIL || !ADMIN_PASSWORD;

let oci;
try {
  oci = require('oci-sdk');
} catch (err) {
  console.warn('oci-sdk not installed; OCI integration will be disabled until you install it.');
}

const hasOciEnv = Boolean(process.env.OCI_TENANCY && process.env.OCI_USER && process.env.OCI_PRIVATE_KEY);
let identityClient = null;
let monitoringClient = null;
let usageClient = null;

if (oci && hasOciEnv) {
  try {
    const provider = new oci.common.SimpleAuthenticationDetailsProvider(
      process.env.OCI_TENANCY,
      process.env.OCI_USER,
      process.env.OCI_FINGERPRINT,
      process.env.OCI_PRIVATE_KEY,
      null,
      oci.common.Region.fromRegionId(process.env.OCI_REGION)
    );

    identityClient = new oci.identity.IdentityClient({ authenticationDetailsProvider: provider });
    monitoringClient = new oci.monitoring.MonitoringClient({ authenticationDetailsProvider: provider });
    usageClient = new oci.usageapi.UsageapiClient({ authenticationDetailsProvider: provider });
  } catch (err) {
    console.error('Failed to initialize OCI clients:', err.message);
  }
} else {
  if (!oci) console.warn('oci-sdk not available. Run `npm install oci-sdk` in the api folder to enable.');
  if (!hasOciEnv) console.warn('OCI environment variables not set; API will return mock data. See api/.env.example');
}

app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

function authRequired(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  return res.status(401).json({ error: 'Authentication required' });
}

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  if (!AUTH_WITH_ANY_CREDENTIALS) {
    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
  }

  req.session.user = {
    provider: 'local',
    email,
    name: email.split('@')[0],
    verified: true,
  };

  return res.json({
    user: req.session.user,
    warning: AUTH_WITH_ANY_CREDENTIALS
      ? 'ADMIN_EMAIL and ADMIN_PASSWORD are not set. Local login accepts any credentials in development.'
      : undefined,
  });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

app.get('/api/auth/status', (req, res) => {
  res.json({
    authenticated: Boolean(req.session.user),
    user: req.session.user || null,
    linkedinConfigured: Boolean(LINKEDIN_CLIENT_ID && LINKEDIN_CLIENT_SECRET),
  });
});

app.get('/api/auth/linkedin', (req, res) => {
  if (!LINKEDIN_CLIENT_ID || !LINKEDIN_CLIENT_SECRET) {
    return res.status(500).send('LinkedIn OAuth is not configured. Please set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET.');
  }

  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;

  const scope = 'r_liteprofile%20r_emailaddress';
  const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${encodeURIComponent(
    LINKEDIN_CLIENT_ID
  )}&redirect_uri=${encodeURIComponent(LINKEDIN_REDIRECT_URI)}&scope=${scope}&state=${state}`;

  return res.redirect(authUrl);
});

app.get('/api/auth/linkedin/callback', async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state || state !== req.session.oauthState) {
    return res.status(400).send('Invalid LinkedIn authentication flow.');
  }

  try {
    const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: LINKEDIN_REDIRECT_URI,
        client_id: LINKEDIN_CLIENT_ID,
        client_secret: LINKEDIN_CLIENT_SECRET,
      }).toString(),
    });

    if (!tokenResponse.ok) {
      const errorBody = await tokenResponse.text();
      return res.status(500).send(`LinkedIn token exchange failed: ${errorBody}`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    const profileResponse = await fetch('https://api.linkedin.com/v2/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!profileResponse.ok) {
      const errorBody = await profileResponse.text();
      return res.status(500).send(`Unable to fetch LinkedIn profile: ${errorBody}`);
    }

    const profileData = await profileResponse.json();
    const emailResponse = await fetch(
      'https://api.linkedin.com/v2/emailAddress?q=members&projection=(elements*(handle~))',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!emailResponse.ok) {
      const errorBody = await emailResponse.text();
      return res.status(500).send(`Unable to fetch LinkedIn email: ${errorBody}`);
    }

    const emailData = await emailResponse.json();
    const email =
      emailData?.elements?.[0]?.['handle~']?.emailAddress ||
      'unknown@linkedin.com';

    req.session.user = {
      provider: 'linkedin',
      linkedinId: profileData.id,
      email,
      name: `${profileData.localizedFirstName || 'Member'} ${profileData.localizedLastName || ''}`.trim(),
      verified: true,
    };

    return res.redirect(`${FRONTEND_URL}?auth=linkedin`);
  } catch (err) {
    console.error('LinkedIn callback error:', err);
    return res.status(500).send('LinkedIn authentication failed.');
  }
});

app.get('/api/overview', authRequired, async (req, res) => {
  if (identityClient) {
    try {
      const compartments = await identityClient.listCompartments({
        compartmentId: process.env.OCI_TENANCY,
      });
      return res.json({
        monthlyCost: '$421.55',
        instances: compartments.data.length,
        avgCpu: '17%',
        budgetRemaining: '$78.45',
        compartments: compartments.data,
      });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.json({
    monthlyCost: '$421.55',
    instances: 23,
    avgCpu: '17%',
    budgetRemaining: '$78.45',
    note: 'Using mock data. Set OCI_* environment variables and install `oci-sdk` to enable live data.',
    compartments: [
      { id: 'mock-1', name: 'Production' },
      { id: 'mock-2', name: 'Staging' },
      { id: 'mock-3', name: 'Shared Services' },
    ],
  });
});

app.get('/api/metrics', authRequired, async (req, res) => {
  if (!monitoringClient) {
    return res.json({
      metrics: [
        { name: 'CPU Utilization', value: '17%' },
        { name: 'Memory Pressure', value: '58%' },
        { name: 'Network Egress', value: '24 Mbps' },
      ],
    });
  }

  try {
    const metrics = await monitoringClient.listMetrics({
      compartmentId: process.env.OCI_TENANCY,
      namespace: 'oci_computeagent',
    });
    res.json({ metrics: metrics.data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/usage', authRequired, async (req, res) => {
  if (!usageClient) {
    return res.json({
      usage: [
        { label: 'Oracle Cloud Infrastructure', cost: 421.55 },
      ],
    });
  }

  try {
    const usage = await usageClient.query({
      compartmentId: process.env.OCI_TENANCY,
      timeUsageStarted: new Date('2026-07-01'),
      timeUsageEnded: new Date('2026-07-31'),
    });
    res.json({ usage: usage.data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/', (req, res) => {
  res.send(`
    <html>
      <head><title>SwiftWave API</title></head>
      <body style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;padding:24px;">
        <h1>SwiftWave API</h1>
        <p>This API server powers the dashboard and authentication flow.</p>
        <ul>
          <li><a href="/api/auth/status">/api/auth/status</a> — current auth state</li>
          <li><a href="/api/auth/login">/api/auth/login</a> — local login endpoint</li>
          <li><a href="/api/auth/linkedin">/api/auth/linkedin</a> — start LinkedIn OAuth</li>
          <li><a href="/api/overview">/api/overview</a> — executive overview</li>
          <li><a href="/api/metrics">/api/metrics</a> — monitoring metrics</li>
          <li><a href="/api/usage">/api/usage</a> — usage / billing data</li>
          <li><a href="/api/health">/api/health</a> — health check</li>
        </ul>
      </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
