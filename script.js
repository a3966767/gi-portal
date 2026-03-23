// ==========================================
// 前端 API 設定：請將此處替換為您的 Google Apps Script Web App URL
// ==========================================
const API_URL = "https://script.google.com/macros/s/AKfycbxoH7tCjquROmsJtSp_9YOxgal7Zau5GQKJ7h1Eolp9n3k1WxNG0j7aR4TghHGN8pHKXQ/exec";
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    fetchSettings();
    fetchFaqs();
    fetchTeam();
});

async function fetchSettings() {
    if (API_URL === "您的_Web_App_URL_請貼在這裡" || API_URL === "") {
        return; // handle failing gracefully early
    }

    try {
        const response = await fetch(`${API_URL}?action=getSettings`);
        const data = await response.json();

        if (data && data.message === 'success' && data.data) {
            const s = data.data;
            // 更新帳號申請按鈕
            if (s.account_app_name) {
                const elName = document.getElementById('btn-account-name');
                if (elName) elName.textContent = s.account_app_name;
            }
            if (s.account_app_url) {
                const elLink = document.getElementById('btn-account-link');
                if (elLink) elLink.href = s.account_app_url;
            }
            // 更新問題回報按鈕
            if (s.issue_report_name) {
                const elName = document.getElementById('btn-issue-name');
                if (elName) elName.textContent = s.issue_report_name;
            }
            if (s.issue_report_url) {
                const elLink = document.getElementById('btn-issue-link');
                if (elLink) elLink.href = s.issue_report_url;
            }
        }
    } catch (error) {
        console.error('Error fetching Settings:', error);
    }
}

async function fetchFaqs() {
    const container = document.getElementById('faq-container');

    if (API_URL === "您的_Web_App_URL_請貼在這裡" || API_URL === "") {
        container.innerHTML = '<div class="loading" style="color:#ef4444;">⚠️ 請先在 script.js 中設定您的 API_URL</div>';
        return;
    }

    try {
        const response = await fetch(`${API_URL}?action=getFaqs`);
        const data = await response.json();

        if (data && data.message === 'success') {
            const faqs = data.data;
            container.innerHTML = '';

            if (faqs.length === 0) {
                container.innerHTML = '<div class="loading">目前沒有任何問答集。</div>';
                return;
            }

            faqs.forEach(faq => {
                const a = document.createElement('a');
                a.href = faq.url;
                a.target = '_blank';
                a.className = 'faq-card';

                a.innerHTML = `
                    <div class="faq-info">
                        <div class="faq-icon">
                            <i class="fa-solid fa-file-lines"></i>
                        </div>
                        <div class="faq-title">${escapeHTML(faq.title)}</div>
                    </div>
                    <div class="faq-arrow">
                        <i class="fa-solid fa-chevron-right"></i>
                    </div>
                `;

                container.appendChild(a);
            });

        } else {
            container.innerHTML = '<div class="loading">無法載入問答集資料。</div>';
        }
    } catch (error) {
        console.error('Error fetching FAQs:', error);
        container.innerHTML = '<div class="loading">連線伺服器發生錯誤。</div>';
    }
}

async function fetchTeam() {
    const container = document.getElementById('team-container');
    if (!container) return;

    if (API_URL === "您的_Web_App_URL_請貼在這裡" || API_URL === "") {
        container.innerHTML = '<div class="loading" style="color:#ef4444;">⚠️ 請先在 script.js 中設定您的 API_URL</div>';
        return;
    }

    try {
        const response = await fetch(`${API_URL}?action=getTeam`);
        const data = await response.json();

        if (data && data.message === 'success') {
            const team = data.data;
            container.innerHTML = '';

            if (team.length === 0) {
                container.innerHTML = '<div class="loading">目前沒有任何團隊成員資訊。</div>';
                return;
            }

            team.forEach(member => {
                const div = document.createElement('div');
                div.className = 'team-card';

                const photoSrc = member.photo_url || 'https://via.placeholder.com/150?text=Photo';
                const descHtml = member.description ? `<div style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 0.8rem;">${escapeHTML(member.description)}</div>` : '';

                div.innerHTML = `
                    <div class="team-photo">
                        <img src="${photoSrc}" alt="${escapeHTML(member.name)}" loading="lazy" onerror="this.src='https://via.placeholder.com/150?text=Error'">
                    </div>
                    <div class="team-name" style="margin-bottom: ${member.description ? '0.2rem' : '0.8rem'};">${escapeHTML(member.name)}</div>
                    ${descHtml}
                    <a href="mailto:${escapeHTML(member.email)}" class="team-email"><i class="fa-solid fa-envelope"></i> Email</a>
                `;

                container.appendChild(div);
            });

        } else {
            container.innerHTML = '<div class="loading">無法載入團隊成員資料。</div>';
        }
    } catch (error) {
        console.error('Error fetching Team:', error);
        container.innerHTML = '<div class="loading">連線伺服器發生錯誤。</div>';
    }
}

// Help prevent XSS
function escapeHTML(str) {
    if (!str) return "";
    return str.toString().replace(/[&<>'"]/g,
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
