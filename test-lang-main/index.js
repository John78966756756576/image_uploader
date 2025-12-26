const express = require('express');
const fetch = require('node-fetch');
const app = express();
const port = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Configuration - Update these with your n8n webhook URLs
const N8N_WEBHOOK_URL = 'https://jonh7538483478.app.n8n.cloud/webhook-test/87476124-4418-43c2-933d-24347b484016';

// Validate webhook URL configuration
function validateWebhookUrl() {
    if (!N8N_WEBHOOK_URL || N8N_WEBHOOK_URL.includes('your-n8n-instance')) {
        console.error('❌ N8N_WEBHOOK_URL is not properly configured!');
        console.error('Please update the N8N_WEBHOOK_URL constant with your actual n8n webhook URL');
        return false;
    }
    return true;
}

// Initial workflow trigger
app.post('/api/start-workflow', async (req, res) => {
    try {
        console.log('Starting n8n workflow...');
        
        const response = await fetch(N8N_WEBHOOK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'start_upload',
                timestamp: new Date().toISOString(),
                ...req.body
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`n8n webhook error (${response.status}):`, errorText);
            throw new Error(`n8n webhook failed: ${response.status} - ${response.statusText}. Please check your webhook URL configuration.`);
        }

        const data = await response.json();
        console.log('n8n response:', data);
        
        res.json(data);
    } catch (error) {
        console.error('Error starting workflow:', error);
        res.status(500).json({ 
            error: 'Failed to start workflow',
            message: error.message,
            hint: 'Please verify your n8n webhook URL is correct and the workflow is active'
        });
    }
});

// Process images directly with wait node webhook
app.post('/api/process-images', async (req, res) => {
    try {
        console.log('Processing images via resumeUrl...');
        
        const resumeUrl = req.query.resumeUrl;
        if (!resumeUrl) {
            throw new Error('resumeUrl is required');
        }

        // Stream the entire request body directly to n8n wait node webhook
        const response = await fetch(resumeUrl, {
            method: 'POST',
            body: req,  // Pass entire request object - NO FILE STORAGE
            duplex: 'half',  // Required for Node.js streaming
            headers: {
                'Content-Type': req.headers['content-type'],
                'Content-Length': req.headers['content-length']
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`n8n wait node error (${response.status}):`, errorText);
            throw new Error(`n8n wait node failed: ${response.status} - ${response.statusText}. Please check your resumeUrl.`);
        }

        const data = await response.json();
        console.log('n8n wait node response:', data);
        
        res.json(data);
    } catch (error) {
        console.error('Error processing images:', error);
        res.status(500).json({ 
            error: 'Failed to process images',
            message: error.message,
            hint: 'Please verify your resumeUrl is correct and the wait node is active'
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        n8n_webhook: N8N_WEBHOOK_URL
    });
});

app.listen(port, () => {
    console.log('🔍 Validating configuration...');
    if (!validateWebhookUrl()) {
        console.log('⚠️  Server started but n8n webhook URL needs configuration');
    } else {
        console.log('✅ Configuration looks good');
    }
    
    console.log(`🚀 Image Uploader running at http://localhost:${port}`);
    console.log(`📡 n8n webhook URL: ${N8N_WEBHOOK_URL}`);
    console.log(`💡 Update N8N_WEBHOOK_URL in index.js with your actual n8n webhook URL`);
});