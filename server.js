const express = require('express');
const crypto = require('crypto');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Enable CORS for all origins (for development)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json());

// ========== ROUTES ==========

// 1. Root route - shows server is working
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>UPI Payment Backend</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          margin: 0;
          padding: 0;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
        }
        .container {
          background: white;
          border-radius: 20px;
          padding: 40px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.3);
          max-width: 800px;
          width: 90%;
          text-align: center;
        }
        h1 {
          color: #333;
          margin-bottom: 10px;
        }
        .success {
          color: #4CAF50;
          font-size: 24px;
          font-weight: bold;
          margin: 20px 0;
        }
        .endpoints {
          background: #f8f9fa;
          border-radius: 15px;
          padding: 25px;
          margin: 30px 0;
          text-align: left;
        }
        ul {
          padding-left: 20px;
        }
        li {
          margin: 10px 0;
          font-size: 16px;
        }
        code {
          background: #333;
          color: #fff;
          padding: 4px 8px;
          border-radius: 5px;
          font-family: 'Courier New', monospace;
        }
        .test-links a {
          display: inline-block;
          margin: 10px;
          padding: 12px 25px;
          background: #4CAF50;
          color: white;
          text-decoration: none;
          border-radius: 50px;
          font-weight: bold;
          transition: transform 0.3s;
        }
        .test-links a:hover {
          transform: translateY(-3px);
          background: #45a049;
        }
        .instructions {
          background: #e8f5e9;
          border-radius: 15px;
          padding: 20px;
          margin: 20px 0;
        }
        .status {
          color: #2196F3;
          font-size: 18px;
          margin: 15px 0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🚀 UPI Payment Backend Server</h1>
        <div class="success">✅ Server is running successfully!</div>
        
        <div class="status">
          <strong>Port:</strong> ${process.env.PORT || 3000}<br>
          <strong>Environment:</strong> ${process.env.NODE_ENV || 'development'}
        </div>
        
        <div class="endpoints">
          <h2>📡 Available API Endpoints:</h2>
          <ul>
            <li><strong>GET <code>/</code></strong> - This homepage</li>
            <li><strong>GET <code>/test</code></strong> - Test endpoint (returns JSON)</li>
            <li><strong>GET <code>/generate-upi-link</code></strong> - Generate signed UPI link (default ₹10)</li>
            <li><strong>GET <code>/generate-upi-link?amount=50.00</code></strong> - Generate with custom amount</li>
            <li><strong>GET <code>/health</code></strong> - Health check endpoint</li>
          </ul>
        </div>
        
        <div class="test-links">
          <h3>🔗 Quick Test Links:</h3>
          <a href="/test" target="_blank">Test Endpoint</a>
          <a href="/generate-upi-link" target="_blank">Generate UPI Link (₹10)</a>
          <a href="/generate-upi-link?amount=25.00" target="_blank">Generate UPI Link (₹25)</a>
        </div>
        
        <div class="instructions">
          <h3>🚀 Next Steps:</h3>
          <ol>
            <li>Open <code>frontend/index.html</code> in browser</li>
            <li>Click "Generate Payment Link" button</li>
            <li>Scan QR code with any UPI app (GPay, PhonePe, Paytm)</li>
            <li>Check console for any errors (F12 → Console)</li>
          </ol>
        </div>
        
        <div style="color: #666; margin-top: 30px;">
          <p><strong>Note:</strong> For production, change the private key in <code>.env</code> file</p>
          <p>Backend URL: <code>http://localhost:${process.env.PORT || 3000}</code></p>
        </div>
      </div>
    </body>
    </html>
  `);
});

// 2. Test endpoint
app.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'UPI Payment Backend API is working!',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    endpoints: {
      root: '/',
      test: '/test',
      generateUpiLink: '/generate-upi-link',
      health: '/health'
    }
  });
});

// 3. Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// 4. Main endpoint - Generate signed UPI link
app.get('/generate-upi-link', (req, res) => {
  try {
    console.log('🔗 Generating UPI link...');
    
    // Get amount from query or use default
    const amount = req.query.amount || '10.00';
    
    // Validate amount
    if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid amount. Please provide a positive number.'
      });
    }
    
    // Format amount to 2 decimal places
    const formattedAmount = parseFloat(amount).toFixed(2);
    
    // Payment parameters (minimal for shorter URL)
    const params = {
      pa: process.env.UPI_VPA || 'panukumar334455@oksbi',
      pn: 'Priyanshu', // Short name
      am: formattedAmount,
      cu: 'INR',
      tn: `Pay ${formattedAmount}` // Short transaction note
    };
    
    console.log('📝 Parameters:', params);
    
    // Create MINIMAL parameter string for shorter QR code
    const paramString = `pa=${params.pa}&am=${params.am}&tn=${encodeURIComponent(params.tn)}`;
    
    // Get private key from environment
    const privateKey = process.env.PRIVATE_KEY || 'test_key';
    
    console.log('🔑 Generating signature...');
    
    // Generate SHA-256 HMAC signature
    const signature = crypto.createHmac('sha256', privateKey)
                          .update(paramString)
                          .digest('hex')
                          .substring(0, 32); // SHORTER signature
    
    console.log('✅ Signature generated:', signature.substring(0, 10) + '...');
    
    // Construct SHORT UPI link (minimal parameters)
    const upiLink = `upi://pay?${paramString}&sign=${signature}`;
    
    console.log('🔗 UPI Link length:', upiLink.length, 'characters');
    
    // Return response
    res.json({
      success: true,
      upiLink: upiLink,
      qrData: upiLink,
      amount: formattedAmount,
      vpa: params.pa,
      name: params.pn,
      signature: signature,
      paramString: paramString,
      timestamp: new Date().toISOString(),
      note: 'Using shortened URL for QR code compatibility'
    });
    
  } catch (error) {
    console.error('❌ Error generating UPI link:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate payment link',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 5. Handle 404 errors
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    requestedUrl: req.originalUrl,
    availableEndpoints: ['/', '/test', '/generate-upi-link', '/health']
  });
});

// ========== START SERVER ==========
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`
  ╔══════════════════════════════════════════════════════════════╗
  ║                                                              ║
  ║  🚀 UPI PAYMENT BACKEND SERVER STARTED SUCCESSFULLY!        ║
  ║                                                              ║
  ╠══════════════════════════════════════════════════════════════╣
  ║                                                              ║
  ║  🌐 Local URL:    http://localhost:${PORT}                   ║
  ║  🔗 Test API:     http://localhost:${PORT}/test              ║
  ║  💰 UPI Generator: http://localhost:${PORT}/generate-upi-link ║
  ║  ❤️  Health Check: http://localhost:${PORT}/health           ║
  ║                                                              ║
  ╠══════════════════════════════════════════════════════════════╣
  ║                                                              ║
  ║  📝 Environment: ${process.env.NODE_ENV || 'development'}    ║
  ║  ⏰ Time: ${new Date().toLocaleTimeString()}                  ║
  ║                                                              ║
  ╚══════════════════════════════════════════════════════════════╝
  
  📌 IMPORTANT: Open frontend/index.html in your browser to use the payment interface.
  `);
});

// Handle server errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});