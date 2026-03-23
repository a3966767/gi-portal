// ==========================================
// 前端 API 設定：請將此處替換為您的 Google Apps Script Web App URL
// ==========================================
const API_URL = "https://script.google.com/macros/s/AKfycbxoH7tCjquROmsJtSp_9YOxgal7Zau5GQKJ7h1Eolp9n3k1WxNG0j7aR4TghHGN8pHKXQ/exec";
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Basic Security Check
    const password = prompt("⚠️ 進入管理後臺需要密碼\n請輸入管理員密碼：");
    if (password !== "gi2026") {
        alert("密碼錯誤，您沒有權限存取此頁面。");
        document.body.innerHTML = '<div style="text-align:center; padding: 5rem; font-family: sans-serif;"><h1>拒絕存取 Access Denied</h1><p>密碼錯誤，請<a href="index.html">返回首頁</a>。</p></div>';
        return; // Stop execution
    }

    // Navigation
    const navLinks = document.querySelectorAll('.nav-links a[data-target]');
    const panels = document.querySelectorAll('.panel');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            panels.forEach(p => p.classList.remove('active-panel'));
            const target = link.getAttribute('data-target');
            document.getElementById(target).classList.add('active-panel');

            document.getElementById('page-title').textContent = link.textContent.trim();
        });
    });

    // Initial fetch
    if (API_URL === "您的_Web_App_URL_請貼在這裡" || API_URL === "") {
        alert("⚠️ [警告] 您尚未在 admin.js 中設定 API_URL，系統將無法正常運作。\n請依導覽文件完成 Google Apps Script 設定並填入網址。");
    } else {
        // Initial fetch
        fetchFaqs();
        fetchPhotos();
        fetchTeam();
        fetchSettings();
    }

    // Form Submits
    document.getElementById('faq-form').addEventListener('submit', handleFaqSubmit);
    document.getElementById('photo-form').addEventListener('submit', handlePhotoSubmit);
    document.getElementById('team-form').addEventListener('submit', handleTeamSubmit);
    document.getElementById('settings-form').addEventListener('submit', handleSettingsSubmit);
});

// --- Settings Management ---

async function fetchSettings() {
    try {
        const response = await fetch(`${API_URL}?action=getSettings`);
        const data = await response.json();

        if (data && data.message === 'success' && data.data) {
            const s = data.data;
            if (s.account_app_name) document.getElementById('setting-account-name').value = s.account_app_name;
            if (s.account_app_url) document.getElementById('setting-account-url').value = s.account_app_url;
            if (s.issue_report_name) document.getElementById('setting-issue-name').value = s.issue_report_name;
            if (s.issue_report_url) document.getElementById('setting-issue-url').value = s.issue_report_url;
        }
    } catch (error) {
        console.error('Error fetching Settings:', error);
        document.getElementById('settings-status').textContent = '載入失敗';
    }
}

async function handleSettingsSubmit(e) {
    e.preventDefault();
    const statusSpan = document.getElementById('settings-status');
    statusSpan.textContent = '儲存中...';
    
    const settingsData = {
        account_app_name: document.getElementById('setting-account-name').value,
        account_app_url: document.getElementById('setting-account-url').value,
        issue_report_name: document.getElementById('setting-issue-name').value,
        issue_report_url: document.getElementById('setting-issue-url').value
    };

    try {
        const response = await fetch(`${API_URL}?action=settings&method=PUT`, {
            method: 'POST',
            body: JSON.stringify(settingsData)
        });

        const data = await response.json();
        if (data.message === 'success') {
            statusSpan.textContent = '儲存成功！';
            setTimeout(() => { statusSpan.textContent = ''; }, 3000);
        } else {
            statusSpan.textContent = '儲存失敗';
            alert('儲存失敗：' + (data.error || '未知錯誤'));
        }
    } catch (error) {
        console.error('Submit settings error:', error);
        statusSpan.textContent = '';
        alert('連線伺服器發生錯誤。');
    }
}

// --- FAQs Management ---

async function fetchFaqs() {
    const tbody = document.getElementById('faqs-tbody');
    try {
        const response = await fetch(`${API_URL}?action=getFaqs`);
        const data = await response.json();

        if (data && data.message === 'success') {
            tbody.innerHTML = '';

            if (data.data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center">目前沒有資料。</td></tr>';
                return;
            }

            data.data.forEach(faq => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${faq.id}</td>
                    <td>${escapeHTML(faq.title)}</td>
                    <td class="url-cell"><a href="${faq.url}" target="_blank" title="${faq.url}">${faq.url}</a></td>
                    <td>
                        <button class="btn-edit" onclick="editFaq('${faq.id}', '${escapeHTML(faq.title).replace(/'/g, "\\'")}', '${faq.url}')"><i class="fa-solid fa-pen"></i> 編輯</button>
                        <button class="btn-danger" onclick="deleteFaq('${faq.id}')"><i class="fa-solid fa-trash"></i> 刪除</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (error) {
        console.error('Error fetching FAQs:', error);
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-danger">連線伺服器發生錯誤。</td></tr>';
    }
}

async function handleFaqSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('faq-id').value;
    const title = document.getElementById('faq-title').value;
    const url = document.getElementById('faq-url').value;

    const method = id ? 'PUT' : 'POST';

    try {
        // Google Apps Script requires data via POST parameter mostly, but we set up JSON raw body parser in Code.gs
        const response = await fetch(`${API_URL}?action=faqs&method=${method}${id ? '&id=' + id : ''}`, {
            method: 'POST',
            body: JSON.stringify({ title, url })
        });

        const data = await response.json();
        if (data.message === 'success') {
            closeFaqModal();
            fetchFaqs(); // refresh
        } else {
            alert('儲存失敗：' + (data.error || '未知錯誤'));
        }
    } catch (error) {
        console.error('Submit error:', error);
        alert('連線伺服器發生錯誤。');
    }
}

async function deleteFaq(id) {
    if (!confirm('確定要刪除這筆問答集嗎？')) return;

    try {
        const response = await fetch(`${API_URL}?action=faqs&method=DELETE&id=${id}`, {
            method: 'POST'
        });
        const data = await response.json();
        if (data.message === 'deleted') {
            fetchFaqs(); // refresh
        } else {
            alert('刪除失敗：' + data.error);
        }
    } catch (error) {
        console.error('Delete error:', error);
        alert('連線伺服器發生錯誤。');
    }
}

// --- Photo Management ---

async function fetchPhotos() {
    const grid = document.getElementById('photos-grid');
    try {
        const response = await fetch(`${API_URL}?action=getPhotos`);
        const data = await response.json();

        if (data && data.message === 'success') {
            grid.innerHTML = '';

            if (data.data.length === 0) {
                grid.innerHTML = '<div class="text-center" style="grid-column: 1/-1;">目前沒有上傳的圖片。</div>';
                return;
            }

            data.data.forEach(photo => {
                const div = document.createElement('div');
                div.className = 'photo-card';
                div.innerHTML = `
                    <button class="delete-photo-btn" onclick="deletePhoto('${photo.id}')" title="刪除圖片"><i class="fa-solid fa-trash"></i></button>
                    <!-- Fallback if URL fails -->
                    <img src="${photo.url}" alt="${photo.original_name}" loading="lazy" onerror="this.src='https://via.placeholder.com/300x150?text=Image+Load+Error'">
                    <div class="photo-info">
                        <div class="photo-name" title="${photo.original_name}">${photo.original_name}</div>
                        <div style="font-size: 0.75rem; color: #64748b; margin-bottom: 0.5rem;">${photo.upload_date || ''}</div>
                        <div class="photo-url" onclick="copyToClipboard('${photo.url}')" title="點擊複製網址">
                            <span>取得網址</span>
                            <i class="fa-solid fa-copy"></i>
                        </div>
                    </div>
                `;
                grid.appendChild(div);
            });
        }
    } catch (error) {
        console.error('Error fetching Photos:', error);
        grid.innerHTML = '<div class="text-center text-danger" style="grid-column: 1/-1;">連線伺服器發生錯誤。</div>';
    }
}

async function handlePhotoSubmit(e) {
    e.preventDefault();
    const fileInput = document.getElementById('photo-file');
    if (!fileInput.files[0]) {
        alert("請選擇一張圖片！");
        return;
    }

    const file = fileInput.files[0];
    const submitBtn = document.querySelector('#photo-form button[type="submit"]');
    submitBtn.textContent = '上傳中... (請耐心等候)';
    submitBtn.disabled = true;

    // Convert file to Base64 for Google Apps Script
    const reader = new FileReader();
    reader.onload = async function () {
        const base64Data = reader.result;

        try {
            // Because Apps Script can struggle with massive payloads in URL params, we use form data simulation
            const formData = new URLSearchParams();
            formData.append('file', base64Data);
            formData.append('filename', file.name);
            formData.append('mimeType', file.type);

            const response = await fetch(`${API_URL}?action=uploadPhoto&method=POST`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: formData.toString()
            });

            const data = await response.json();
            if (data.message === 'success') {
                closePhotoModal();
                fetchPhotos(); // refresh
                alert("上傳成功！");
            } else {
                alert('上傳失敗：' + (data.error || '未知錯誤'));
            }
        } catch (error) {
            console.error('Upload error:', error);
            alert('連線伺服器發生錯誤或檔案太大。建議圖片大小不要超過 2MB。');
        } finally {
            submitBtn.textContent = '開始上傳';
            submitBtn.disabled = false;
        }
    };

    reader.onerror = function () {
        alert("讀取檔案失敗！");
        submitBtn.textContent = '開始上傳';
        submitBtn.disabled = false;
    };

    reader.readAsDataURL(file);
}

async function deletePhoto(id) {
    if (!confirm('確定要刪除這張照片嗎？（系統會嘗試將檔案移至 Google Drive 垃圾桶，並從試算表中移除紀錄）')) return;

    try {
        const response = await fetch(`${API_URL}?action=photos&method=DELETE&id=${id}`, {
            method: 'POST'
        });
        const data = await response.json();
        if (data.message === 'deleted') {
            fetchPhotos(); // refresh
        } else {
            alert('刪除失敗：' + data.error);
        }
    } catch (error) {
        console.error('Delete error:', error);
        alert('連線伺服器發生錯誤。');
    }
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        alert('網址已複製到剪貼簿！');
    }).catch(err => {
        console.error('Could not copy text: ', err);
        prompt("複製失敗，請手動複製以下網址:", text);
    });
}

// --- Team Management ---

async function fetchTeam() {
    const tbody = document.getElementById('team-tbody');
    try {
        const response = await fetch(`${API_URL}?action=getTeam`);
        const data = await response.json();

        if (data && data.message === 'success') {
            tbody.innerHTML = '';

            if (data.data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center">目前沒有團隊成員資料。</td></tr>';
                return;
            }

            data.data.forEach(member => {
                const tr = document.createElement('tr');
                const photoSrc = member.photo_url || 'https://via.placeholder.com/150?text=Photo';
                // Add description parsing
                const descStr = member.description || '';
                tr.innerHTML = `
                    <td>
                        <img src="${photoSrc}" style="width: 50px; height: 50px; border-radius: 50%; object-fit: cover;" alt="photo">
                    </td>
                    <td>${escapeHTML(member.name)}</td>
                    <td>${escapeHTML(descStr)}</td>
                    <td>${escapeHTML(member.email)}</td>
                    <td>
                        <button class="btn-edit" onclick="editTeam('${member.id}', '${escapeHTML(member.name).replace(/'/g, "\\'")}', '${escapeHTML(descStr).replace(/'/g, "\\'")}', '${escapeHTML(member.email).replace(/'/g, "\\'")}', '${member.photo_url}')"><i class="fa-solid fa-pen"></i> 編輯</button>
                        <button class="btn-danger" onclick="deleteTeam('${member.id}')"><i class="fa-solid fa-trash"></i> 刪除</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (error) {
        console.error('Error fetching Team:', error);
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">連線伺服器發生錯誤。</td></tr>';
    }
}

async function handleTeamSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('team-id').value;
    const name = document.getElementById('team-name').value;
    const desc = document.getElementById('team-desc').value;
    const email = document.getElementById('team-email').value;
    const photo_url = document.getElementById('team-photo-url').value;

    const method = id ? 'PUT' : 'POST';

    try {
        const response = await fetch(`${API_URL}?action=team&method=${method}${id ? '&id=' + id : ''}`, {
            method: 'POST',
            body: JSON.stringify({ name, description: desc, email, photo_url })
        });

        const data = await response.json();
        if (data.message === 'success') {
            closeTeamModal();
            fetchTeam(); // refresh
        } else {
            alert('儲存失敗：' + (data.error || '未知錯誤'));
        }
    } catch (error) {
        console.error('Submit error:', error);
        alert('連線伺服器發生錯誤。');
    }
}

async function deleteTeam(id) {
    if (!confirm('確定要刪除這位團隊成員嗎？')) return;

    try {
        const response = await fetch(`${API_URL}?action=team&method=DELETE&id=${id}`, {
            method: 'POST'
        });
        const data = await response.json();
        if (data.message === 'deleted') {
            fetchTeam(); // refresh
        } else {
            alert('刪除失敗：' + data.error);
        }
    } catch (error) {
        console.error('Delete error:', error);
        alert('連線伺服器發生錯誤。');
    }
}

// --- Modals Management ---

function openFaqModal() {
    document.getElementById('faq-id').value = '';
    document.getElementById('faq-title').value = '';
    document.getElementById('faq-url').value = '';
    document.getElementById('modal-title').textContent = '新增問答集';
    document.getElementById('faq-modal').style.display = 'flex';
}

function editFaq(id, title, url) {
    document.getElementById('faq-id').value = id;
    document.getElementById('faq-title').value = title;
    document.getElementById('faq-url').value = url;
    document.getElementById('modal-title').textContent = '編輯問答集';
    document.getElementById('faq-modal').style.display = 'flex';
}

function closeFaqModal() {
    document.getElementById('faq-modal').style.display = 'none';
}

function openPhotoModal() {
    document.getElementById('photo-form').reset();
    document.getElementById('upload-preview').innerHTML = '';
    document.getElementById('photo-modal').style.display = 'flex';
}

function closePhotoModal() {
    document.getElementById('photo-modal').style.display = 'none';
}

function openTeamModal() {
    document.getElementById('team-id').value = '';
    document.getElementById('team-name').value = '';
    document.getElementById('team-desc').value = '';
    document.getElementById('team-email').value = '';
    document.getElementById('team-photo-url').value = '';
    document.getElementById('team-modal-title').textContent = '新增團隊成員';
    document.getElementById('team-modal').style.display = 'flex';
}

function editTeam(id, name, desc, email, photo_url) {
    document.getElementById('team-id').value = id;
    document.getElementById('team-name').value = name;
    document.getElementById('team-desc').value = desc;
    document.getElementById('team-email').value = email;
    document.getElementById('team-photo-url').value = photo_url;
    document.getElementById('team-modal-title').textContent = '編輯團隊成員';
    document.getElementById('team-modal').style.display = 'flex';
}

function closeTeamModal() {
    document.getElementById('team-modal').style.display = 'none';
}

// File preview
document.getElementById('photo-file').addEventListener('change', function (e) {
    const file = e.target.files[0];
    const preview = document.getElementById('upload-preview');
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function (e) {
            preview.innerHTML = `<img src="${e.target.result}" style="max-width: 100%; height: auto; border-radius: 8px; margin-top: 1rem;">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '';
    }
});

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
