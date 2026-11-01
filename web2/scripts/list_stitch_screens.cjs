const https = require('https');

const key = 'AQ.Ab8RN6JbL3m0X9mMDLmksMQwCEi-YHNf4xf0Iqhs2BDJbWY8Rw';
const projectId = '3068030172997942932';
const options = {
  hostname: 'stitch.googleapis.com',
  path: `/v1/projects/${projectId}/screens`,
  method: 'GET',
  headers: {
    'X-Goog-Api-Key': key,
    'Content-Type': 'application/json'
  }
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Status Code:', res.statusCode);
    try {
      const parsed = JSON.parse(data);
      console.log('Total screens:', parsed.screens ? parsed.screens.length : 0);
      if (parsed.screens) {
        parsed.screens.forEach((s, idx) => {
          console.log(`--- Screen ${idx + 1} ---`);
          console.log('Name:', s.name);
          console.log('Title:', s.title);
          console.log('Screenshot URL:', s.screenshot ? s.screenshot.downloadUrl : 'none');
          console.log('HTML URL:', s.htmlCode ? s.htmlCode.downloadUrl : 'none');
        });
      } else {
        console.log('Raw data:', data);
      }
    } catch (err) {
      console.error('Parse error:', err, data);
    }
  });
});

req.on('error', e => console.error('Error:', e));
req.end();
