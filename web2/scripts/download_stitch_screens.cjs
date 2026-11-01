const https = require('https');
const fs = require('fs');
const path = require('path');

const key = 'AQ.Ab8RN6JbL3m0X9mMDLmksMQwCEi-YHNf4xf0Iqhs2BDJbWY8Rw';
const outDir = path.resolve(__dirname, '../../.taste-skill/stitch_downloads');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const screens = [
  {
    id: 'screen1',
    title: 'Bảng Điều Khiển Giám Sát Thị Giác AI Đàn Bò Sữa',
    screenId: '96d6359cd0fb44ba9125d88e3747e3b0',
    screenshotUrl: 'https://stitch.googleapis.com/v1/projects/3068030172997942932/files/screenshot_00065eb9fc711b5702a99f0be02a054b:download',
    htmlUrl: 'https://stitch.googleapis.com/v1/projects/3068030172997942932/files/96d6359cd0fb44ba9125d88e3747e3b0:download'
  },
  {
    id: 'screen2',
    title: 'Bảng Điều Khiển Giám Sát Bò Sữa AI - Tối Giản Apple Style',
    screenId: '43298069a65948499d919e29a98ee80a',
    screenshotUrl: 'https://stitch.googleapis.com/v1/projects/3068030172997942932/files/screenshot_00065eba0ac2e458052294e30f3557cd:download',
    htmlUrl: 'https://stitch.googleapis.com/v1/projects/3068030172997942932/files/43298069a65948499d919e29a98ee80a:download'
  },
  {
    id: 'screen3',
    title: 'AI Dairy Cattle Vision IOC - Central Telemetry Command',
    screenId: '156cd549432f45fb953b36960799b9b5',
    screenshotUrl: 'https://stitch.googleapis.com/v1/projects/3068030172997942932/files/screenshot_00065eba013d9d6005229bf5051eb474:download',
    htmlUrl: 'https://stitch.googleapis.com/v1/projects/3068030172997942932/files/156cd549432f45fb953b36960799b9b5:download'
  }
];

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const req = https.get(url, {
      headers: {
        'X-Goog-Api-Key': key
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // handle redirect
        https.get(res.headers.location, (redirectRes) => {
          redirectRes.pipe(file);
          file.on('finish', () => file.close(resolve));
        }).on('error', reject);
        return;
      }
      res.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
    });
    req.on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function run() {
  for (const s of screens) {
    console.log(`Downloading ${s.title}...`);
    const imgDest = path.join(outDir, `${s.id}_screenshot.png`);
    const htmlDest = path.join(outDir, `${s.id}.html`);
    try {
      await downloadFile(s.screenshotUrl, imgDest);
      console.log(`  Saved image: ${imgDest}`);
      await downloadFile(s.htmlUrl, htmlDest);
      console.log(`  Saved html: ${htmlDest}`);
    } catch (e) {
      console.error(`  Error downloading ${s.id}:`, e.message);
    }
  }
  console.log('All downloads completed!');
}

run();
