const https = require('https');

// 您部署的 Google Apps Script Web App URL
const API_URL = "https://script.google.com/macros/s/AKfycbxoH7tCjquROmsJtSp_9YOxgal7Zau5GQKJ7h1Eolp9n3k1WxNG0j7aR4TghHGN8pHKXQ/exec?action=getTeam";

// 測試設定
const CONCURRENT_REQUESTS = 10; // 同時發出的請求數量 (併發數)
const TOTAL_REQUESTS = 50;      // 總共要發出的請求數量

let completedRequests = 0;
let successCount = 0;
let errorCount = 0;
let startTime = Date.now();

console.log(`🚀 開始壓力測試 Google Apps Script API (Node.js 版)...`);
console.log(`總請求數: ${TOTAL_REQUESTS}`);
console.log(`並發數: ${CONCURRENT_REQUESTS}\n`);

// 發送單一請求的函數
function sendRequest(id) {
    return new Promise((resolve) => {
        const reqStartTime = Date.now();

        // 因為 Apps Script 在處理 GET 請求時會有重新導向 (302 Redirect) 的狀況
        https.get(API_URL, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                const duration = Date.now() - reqStartTime;

                // HTTP 200 算成功，或者是 302 重新導向 (Apps Script 特性)
                if (res.statusCode === 200 || res.statusCode === 302) {
                    successCount++;
                } else {
                    errorCount++;
                    console.log(`\n❌ 請求 #${id} 失敗 (${duration}ms) - 狀態碼: ${res.statusCode}`);
                }

                resolve();
            });
        }).on("error", (err) => {
            const duration = Date.now() - reqStartTime;
            errorCount++;
            console.log(`\n❌ 請求 #${id} 發生錯誤 (${duration}ms) - ${err.message}`);
            resolve();
        });
    });
}

// 控制總發送量與並發量的函數
async function runLoadTest() {
    let activePromises = [];
    let currentId = 1;

    // 啟動第一批並發請求
    for (let i = 0; i < Math.min(CONCURRENT_REQUESTS, TOTAL_REQUESTS); i++) {
        activePromises.push(startNextRequest());
    }

    async function startNextRequest() {
        if (currentId > TOTAL_REQUESTS) return; // 所有的請求都已經發出

        const id = currentId++;
        await sendRequest(id);

        completedRequests++;

        // 印出進度條
        process.stdout.write(`\r進度: ${completedRequests} / ${TOTAL_REQUESTS}  (成功: ${successCount}, 失敗: ${errorCount})`);

        // 這個請求結束後，馬上啟動下一個填補空缺，維持並發數
        if (currentId <= TOTAL_REQUESTS) {
            await startNextRequest();
        }
    }

    // 等待所有請求完成
    await Promise.all(activePromises);

    const totalDuration = (Date.now() - startTime) / 1000;

    console.log('\n\n======================================');
    console.log('📊 壓力測試結果 (Node.js)');
    console.log('======================================');
    console.log(`耗時:     ${totalDuration.toFixed(2)} 秒`);
    console.log(`總請求數: ${TOTAL_REQUESTS}`);
    console.log(`成功數:   ${successCount}`);
    console.log(`失敗數:   ${errorCount}`);
    console.log(`QPS (每秒請求): ${(TOTAL_REQUESTS / totalDuration).toFixed(2)} req/sec`);
    console.log('======================================');

    if (errorCount > 0) {
        console.log(`\n⚠️ 警告：發現 ${errorCount} 個失敗的請求。這代表 Google Apps Script 可能已經達到了它的頻率限制 (Rate Limit)，或者回應不穩定。`);
    } else {
        console.log(`\n✅ 穩定度極佳！在此並發量下，Google Apps Script 完全能夠應付您的請求。`);
    }
}

runLoadTest();
