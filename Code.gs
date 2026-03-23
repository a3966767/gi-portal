// ==========================================
// 帳號申請與問題回報中心 - Google Apps Script 後端
// ==========================================
// 1. 請在您的 Google Drive 建立一個新的「Google 試算表 (Google Sheets)」。
// 2. 將試算表的名稱命名為「Portal App Data」。
// 3. 點選上方選單的：擴充功能 > Apps Script。
// 4. 將目前的程式碼全部刪除，並貼上以下所有程式碼。
// 5. 將下方的 FOLDER_ID 替換為您的 Google Drive 資料夾 ID (用於儲存圖片)。
// 6. 點選上方的「儲存」圖示，然後點擊右上角的「部署」>「新增部署」。
// 7. 選取類型為「網頁應用程式 (Web App)」。
//    - 執行身分：我 (您的 Google 帳號)
//    - 誰可以存取：所有人 (任何人)
// 8. 授權後，您會得到一串「網頁應用程式網址 (Web App URL)」，請將其複製。
// 9. 將這串 URL 填入我們前臺程式的 `API_URL` 變數中。

// ==========================================
// ⚙️ 設定區
// ==========================================

// 請在這裡填寫您的 Google Drive 資料夾 ID (用來存照片)
// (例如資料夾網址為 drive.google.com/drive/folders/1abc2def...，則 ID 為 1abc2def...)
const FOLDER_ID = "請在此貼上您的資料夾ID";

const SHEET_FAQS_NAME = "FAQs";
const SHEET_PHOTOS_NAME = "Photos";
const SHEET_TEAM_NAME = "Team";
const SHEET_SETTINGS_NAME = "Settings";

// ==========================================
// 🚀 初始化與安裝
// ==========================================
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 建立 FAQs 工作表
  let faqSheet = ss.getSheetByName(SHEET_FAQS_NAME);
  if (!faqSheet) {
    faqSheet = ss.insertSheet(SHEET_FAQS_NAME);
    faqSheet.appendRow(["ID", "Title", "URL"]);
    faqSheet.getRange("A1:C1").setFontWeight("bold");
    
    // 寫入預設資料
    const defaultData = [
      [1, 'Nielsen', 'https://notebooklm.google.com/notebook/457f1c84-76ba-45d8-a1f8-9aabe99a9ab6/preview?authuser=1'],
      [2, 'Audience Tools', 'https://notebooklm.google.com/notebook/a51abe9b-9a55-42a8-bc4a-a3d657e0fb48/preview'],
      [3, 'Influential & Social Tools FAQ', 'https://notebooklm.google.com/notebook/5d7d91a3-4c26-4475-a645-b183a92a5c0e?authuser=1'],
      [4, 'Market Intelligence Tools', 'https://notebooklm.google.com/notebook/3bbd831d-5f67-41cc-b3ab-4604ef513757/preview?authuser=1'],
      [5, 'Planning Tools', 'https://notebooklm.google.com/notebook/0956e6b9-91eb-4ec1-ad74-365cba70329e/preview?authuser=1'],
      [6, 'Web Analytics & Measurement Tools', 'https://notebooklm.google.com/notebook/a0f115f1-4773-4b71-b381-21c0a1a76ed5/preview?authuser=1'],
      [7, 'Creative Tools', 'https://notebooklm.google.com/notebook/a19307b3-1f24-429a-a7b6-7b5a2ecb8b5c/preview']
    ];
    faqSheet.getRange(2, 1, defaultData.length, 3).setValues(defaultData);
  }

  // 建立 Photos 工作表
  let photoSheet = ss.getSheetByName(SHEET_PHOTOS_NAME);
  if (!photoSheet) {
    photoSheet = ss.insertSheet(SHEET_PHOTOS_NAME);
    photoSheet.appendRow(["ID", "File Name", "URL", "Upload Time", "File ID"]);
    photoSheet.getRange("A1:E1").setFontWeight("bold");
  }

  // 建立 Team 工作表
  let teamSheet = ss.getSheetByName(SHEET_TEAM_NAME);
  if (!teamSheet) {
    teamSheet = ss.insertSheet(SHEET_TEAM_NAME);
    teamSheet.appendRow(["ID", "Name", "Description", "Email", "Photo URL"]); // 新增 Description
    teamSheet.getRange("A1:E1").setFontWeight("bold");
    
    // 寫入預設資料 (加入空的 Description)
    const defaultTeamData = [
      [1, 'Mia Yang', '', 'mia.yang@publicisgroupe.com', 'https://via.placeholder.com/150?text=Photo'],
      [2, 'Joann Chiang', '', 'joann.chiang@publicisgroupe.com', 'https://via.placeholder.com/150?text=Photo'],
      [3, 'Wendy Chiu', '', 'wendy.chiu@publicisgroupe.com', 'https://via.placeholder.com/150?text=Photo'],
      [4, 'Yui Chen', '', 'yui.chen@publicisgroupe.com', 'https://via.placeholder.com/150?text=Photo'],
      [5, 'Tina Fang', '', 'tina.fang@publicisgroupe.com', 'https://via.placeholder.com/150?text=Photo'],
      [6, 'Simon Kuo', '', 'simon.kuo@publicisgroupe.com', 'https://via.placeholder.com/150?text=Photo']
    ];
    teamSheet.getRange(2, 1, defaultTeamData.length, 5).setValues(defaultTeamData);
  }

  // 建立 Settings 工作表
  let settingsSheet = ss.getSheetByName(SHEET_SETTINGS_NAME);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(SHEET_SETTINGS_NAME);
    settingsSheet.appendRow(["Key", "Value"]);
    settingsSheet.getRange("A1:B1").setFontWeight("bold");
    
    // 寫入預設設定
    const defaultSettings = [
      ['account_app_name', '帳號申請'],
      ['account_app_url', 'https://forms.gle/GJ5w7dJEHcya5GMJA'],
      ['issue_report_name', '問題回報'],
      ['issue_report_url', 'https://forms.gle/NCj4hWEvAfkhcXvr7']
    ];
    settingsSheet.getRange(2, 1, defaultSettings.length, 2).setValues(defaultSettings);
  }
}

// ==========================================
// 🌐 HTTP GET (取得資料)
// ==========================================
function doGet(e) {
  // 自動建立缺少的工作表
  setupSheets();
  
  const action = e.parameter.action;
  
  if (action === "getFaqs") {
    return createJsonResponse(getFaqsData());
  } else if (action === "getPhotos") {
    return createJsonResponse(getPhotosData());
  } else if (action === "getTeam") {
    return createJsonResponse(getTeamData());
  } else if (action === "getSettings") {
    return createJsonResponse(getSettingsData());
  }
  
  return createJsonResponse({ "message": "success", "info": "API is running. Use parameters action=getFaqs, getPhotos, getTeam, or getSettings" });
}

// ==========================================
// 🔄 HTTP POST (新增/修改/上傳)
// ==========================================
function doPost(e) {
  const method = e.parameter.method || "POST";
  
  try {
    // 路由: FAQs
    if (e.parameter.action === "faqs") {
      let data;
      // Apps Script 原生 POST payload 或 FormData 處理
      if (e.postData && e.postData.contents) {
        data = JSON.parse(e.postData.contents);
      } else {
         data = { title: e.parameter.title, url: e.parameter.url };
      }

      if (method === "POST") {
        return createJsonResponse(addFaq(data.title, data.url));
      } else if (method === "PUT") {
        return createJsonResponse(updateFaq(e.parameter.id, data.title, data.url));
      } else if (method === "DELETE") {
        return createJsonResponse(deleteFaq(e.parameter.id));
      }
    }
    
    // 路由: Photos
    if (e.parameter.action === "uploadPhoto" && method === "POST") {
       return createJsonResponse(uploadPhoto(e));
    } else if (e.parameter.action === "photos" && method === "DELETE") {
       return createJsonResponse(deletePhoto(e.parameter.id));
    }

    // 路由: Team
    if (e.parameter.action === "team") {
      let data;
      if (e.postData && e.postData.contents) {
        data = JSON.parse(e.postData.contents);
      } else {
         data = { name: e.parameter.name, description: e.parameter.description, email: e.parameter.email, photo_url: e.parameter.photo_url };
      }

      if (method === "POST") {
        return createJsonResponse(addTeamMember(data.name, data.description, data.email, data.photo_url));
      } else if (method === "PUT") {
        return createJsonResponse(updateTeamMember(e.parameter.id, data.name, data.description, data.email, data.photo_url));
      } else if (method === "DELETE") {
        return createJsonResponse(deleteTeamMember(e.parameter.id));
      }
    }

    // 路由: Settings
    if (e.parameter.action === "settings") {
      let data;
      if (e.postData && e.postData.contents) {
        data = JSON.parse(e.postData.contents);
      } else {
         return createJsonResponse({ "error": "Settings requires JSON payload", "message": "error" });
      }

      if (method === "PUT") {
        return createJsonResponse(updateSettings(data));
      }
    }
    
  } catch (error) {
    return createJsonResponse({ "error": error.toString(), "message": "error" });
  }

  return createJsonResponse({ "error": "Invalid Route or Method", "message": "error" });
}

// ==========================================
// 📚 資料處理邏輯 - FAQs
// ==========================================
function getFaqsData() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_FAQS_NAME);
  if (!sheet) return { message: "error", error: "Please run setupSheets() first" };
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { message: "success", data: [] };
  
  const result = [];
  // Skip header
  for (let i = 1; i < data.length; i++) {
    result.push({
      id: data[i][0],
      title: data[i][1],
      url: data[i][2]
    });
  }
  return { message: "success", data: result };
}

function addFaq(title, url) {
  if (!title || !url) throw new Error("Title and URL required");
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_FAQS_NAME);
  const newId = new Date().getTime(); // 使用 Timestamp 作為簡單 ID
  sheet.appendRow([newId, title, url]);
  return { message: "success", data: { id: newId, title, url } };
}

function updateFaq(id, title, url) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_FAQS_NAME);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    // Spreadsheet ID 通常會被讀成數字或字串，保險起見用 == 比較
    if (data[i][0] == id) {
      if (title) sheet.getRange(i + 1, 2).setValue(title);
      if (url) sheet.getRange(i + 1, 3).setValue(url);
      return { message: "success" };
    }
  }
  throw new Error("FAQ not found");
}

function deleteFaq(id) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_FAQS_NAME);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] == id) {
      sheet.deleteRow(i + 1);
      return { message: "deleted" };
    }
  }
  throw new Error("FAQ not found");
}

// ==========================================
// 🖼️ 資料處理邏輯 - Photos
// ==========================================
function getPhotosData() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PHOTOS_NAME);
  if (!sheet) return { message: "error", error: "Please run setupSheets() first" };
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { message: "success", data: [] };
  
  const result = [];
  // 回傳最新資料放前面
  for (let i = data.length - 1; i >= 1; i--) {
    result.push({
      id: data[i][0],
      original_name: data[i][1],
      url: data[i][2],
      upload_date: data[i][3],
      file_id: data[i][4]
    });
  }
  return { message: "success", data: result };
}

function uploadPhoto(e) {
  if (!e.parameters.file || !e.parameters.filename) {
    throw new Error("Missing file or filename parameter.");
  }
  
  // 取得目標資料夾
  let folder;
  try {
     folder = DriveApp.getFolderById(FOLDER_ID);
  } catch(error) {
     throw new Error("Invalid FOLDER_ID. Please update the FOLDER_ID variable in the script.");
  }

  // 解碼前端傳來的 Base64 字串
  const fileData = e.parameters.file[0];
  const filename = e.parameters.filename[0];
  const mimeType = e.parameters.mimeType ? e.parameters.mimeType[0] : "image/jpeg";
  
  // Base64 會帶有 "data:image/jpeg;base64,..." 前綴，需移除並轉成 Blob
  const base64Data = fileData.split(",")[1] || fileData;
  const decodedData = Utilities.base64Decode(base64Data);
  const blob = Utilities.newBlob(decodedData, mimeType, filename);
  
  // 將檔案新增至 Drive
  const newFile = folder.createFile(blob);
  // 設定權限讓所有人可以經由連結檢視
  newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  // 產生可直接引用的圖片連結 (使用網頁顯示圖片的特殊 URL 格式)
  const fileId = newFile.getId();
  const directUrl = "https://lh3.googleusercontent.com/d/" + fileId;
  
  // 寫入試算表
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PHOTOS_NAME);
  const newId = new Date().getTime();
  const uploadTime = new Date().toLocaleString();
  
  sheet.appendRow([newId, filename, directUrl, uploadTime, fileId]);
  
  return {
    message: "success", 
    file: { 
      id: newId, 
      original_name: filename, 
      url: directUrl 
    }
  };
}

function deletePhoto(id) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PHOTOS_NAME);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] == id) {
      const fileId = data[i][4];
      
      // 嘗試從 Drive 刪除實體檔案（如果發生錯誤只是忽略）
      if (fileId) {
        try {
          DriveApp.getFileById(fileId).setTrashed(true);
        } catch(e) {}
      }
      
      // 從試算表中刪除紀錄
      sheet.deleteRow(i + 1);
      return { message: "deleted" };
    }
  }
  throw new Error("Photo not found");
}

// ==========================================
// 👥 資料處理邏輯 - Team
// ==========================================
function getTeamData() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_TEAM_NAME);
  if (!sheet) return { message: "error", error: "Please run setupSheets() first" };
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { message: "success", data: [] };
  
  // 檢查標題，如果沒有 Description 欄位就自動補齊並重新寫入
  const headers = data[0];
  let descColIndex = headers.indexOf("Description");
  
  if (descColIndex === -1) {
    // 進行欄位升級 Migration
    sheet.insertColumnAfter(2); // Name is column 2, insert after Name
    sheet.getRange(1, 3).setValue("Description");
    descColIndex = 2; // array is 0-indexed, so it's index 2
    // 重新取得資料
    const newData = sheet.getDataRange().getValues();
    
    const result = [];
    for (let i = 1; i < newData.length; i++) {
      result.push({
        id: newData[i][0],
        name: newData[i][1],
        description: newData[i][2],
        email: newData[i][3],
        photo_url: newData[i][4]
      });
    }
    return { message: "success", data: result, migrated: true };
  }

  const result = [];
  for (let i = 1; i < data.length; i++) {
    result.push({
      id: data[i][0],
      name: data[i][1],
      description: data[i][2],
      email: data[i][3],
      photo_url: data[i][4]
    });
  }
  return { message: "success", data: result };
}

function addTeamMember(name, description, email, photo_url) {
  if (!name || !email) throw new Error("Name and Email required");
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_TEAM_NAME);
  const newId = new Date().getTime();
  sheet.appendRow([newId, name, description || "", email, photo_url || ""]);
  return { message: "success", data: { id: newId, name, description: description || "", email, photo_url: photo_url || "" } };
}

function updateTeamMember(id, name, description, email, photo_url) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_TEAM_NAME);
  const data = sheet.getDataRange().getValues();
  
  // 要考慮欄位順序是否有升級過，最安全的作法是從 header 取得索引
  const headers = data[0];
  const emailIndex = headers.indexOf("Email");
  const urlIndex = headers.indexOf("Photo URL");
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] == id) {
      if (name !== undefined) sheet.getRange(i + 1, 2).setValue(name);
      if (description !== undefined) sheet.getRange(i + 1, 3).setValue(description);
      if (email !== undefined) sheet.getRange(i + 1, emailIndex + 1).setValue(email);
      if (photo_url !== undefined) sheet.getRange(i + 1, urlIndex + 1).setValue(photo_url);
      return { message: "success" };
    }
  }
  throw new Error("Team member not found");
}

function deleteTeamMember(id) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_TEAM_NAME);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] == id) {
      sheet.deleteRow(i + 1);
      return { message: "deleted" };
    }
  }
  throw new Error("Team member not found");
}

// ==========================================
// ⚙️ 資料處理邏輯 - Settings
// ==========================================
function getSettingsData() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SETTINGS_NAME);
  if (!sheet) return { message: "error", error: "Please run setupSheets() first" };
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { message: "success", data: {} };
  
  const result = {};
  for (let i = 1; i < data.length; i++) {
    const key = data[i][0];
    const value = data[i][1];
    if (key) {
      result[key] = value;
    }
  }
  return { message: "success", data: result };
}

function updateSettings(settingsObj) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SETTINGS_NAME);
  if (!sheet) throw new Error("Settings sheet not found");
  
  const data = sheet.getDataRange().getValues();
  // 建立 Key 到 Row Index 的 Mapping
  const keyRowMap = {};
  for (let i = 1; i < data.length; i++) {
    keyRowMap[data[i][0]] = i + 1;
  }
  
  // 更新或新增
  for (const [key, value] of Object.entries(settingsObj)) {
    if (keyRowMap[key]) {
       sheet.getRange(keyRowMap[key], 2).setValue(value);
    } else {
       sheet.appendRow([key, value]);
    }
  }
  
  return { message: "success" };
}

// ==========================================
// 🛠️ 輔助功能
// ==========================================
// 用於正確回傳 JSON 格式並修正 CORS 的輔助函數
function createJsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
