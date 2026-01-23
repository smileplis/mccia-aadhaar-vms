// ====================================================================================
// MCCIA VISITOR MANAGEMENT SYSTEM - APPS SCRIPT
// Updated for Aadhaar Verifiable Credential Integration
// ====================================================================================
//
// CHANGES FROM ORIGINAL:
// 1. Made 'email' field optional (Aadhaar provides name/mobile, not always email)
// 2. Added 'VerifiedViaAadhaar' column to track Aadhaar-verified visitors
// 3. Enhanced email template with Aadhaar verification badge
// 4. Added mobile number prominently in notification
//
// DEPLOYMENT INSTRUCTIONS:
// 1. Open your Google Sheet
// 2. Go to Extensions > Apps Script
// 3. Replace Code.gs with this script
// 4. Click Deploy > Manage deployments > Edit > New version
// 5. Click Deploy
// ====================================================================================

const VISITORS_SHEET_NAME = "Visitors";
const BRANCHES_SHEET_NAME = "Branches";
const DIRECTORS_SHEET_NAME = "Directors";

// --- CONFIGURATION FOR SPECIAL ROUTING ---
const SPECIAL_SHEET_ID = "1HnQd-zYhMfsiuvnNLbIwM2ETvi3jxZ64pxvp-QLKFZk"; 
const SPECIAL_SHEET_NAME = "Kirti & Sonal Visitors";
const SPECIAL_HOST_EMAILS = ["kirtik@mcciapune.com", "sonalp@mcciapune.com"];

// Updated headers to include Aadhaar verification status
const VISITORS_HEADERS = ["Timestamp", "VisitorID", "Name", "Email", "Company", "Designation", "MobileNumber", "Purpose", "Host", "HostEmail", "BranchLocation", "VerifiedViaAadhaar"];
const BRANCHES_HEADERS = ["Name", "Lat", "Lon"];
const DIRECTORS_HEADERS = ["Name", "Email", "Location"];

/**
 * Helper function to get a sheet by name, or create it with headers if it doesn't exist.
 */
function getOrCreateSheet(spreadsheet, sheetName, headers) {
  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    headerRange.setFontWeight("bold");
    sheet.setFrozenRows(1);
    headers.forEach((_, i) => sheet.autoResizeColumn(i + 1));
  } else if (sheet.getLastRow() === 0) {
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    headerRange.setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Handles GET requests to fetch configuration data (branches and directors).
 */
function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const branchesSheet = getOrCreateSheet(ss, BRANCHES_SHEET_NAME, BRANCHES_HEADERS);
    const directorsSheet = getOrCreateSheet(ss, DIRECTORS_SHEET_NAME, DIRECTORS_HEADERS);

    const branchesData = branchesSheet.getLastRow() > 1 ? branchesSheet.getRange(2, 1, branchesSheet.getLastRow() - 1, BRANCHES_HEADERS.length).getValues() : [];
    const branches = branchesData
      .map(row => ({ name: row[0], lat: parseFloat(row[1]), lon: parseFloat(row[2]) }))
      .filter(b => b.name && !isNaN(b.lat) && !isNaN(b.lon));

    const directorsData = directorsSheet.getLastRow() > 1 ? directorsSheet.getRange(2, 1, directorsSheet.getLastRow() - 1, DIRECTORS_HEADERS.length).getValues() : [];
    const directors = directorsData
      .map(row => ({ name: row[0], email: row[1], location: row[2] }))
      .filter(d => d.name && d.email && d.location);

    const settings = { branches, directors };
    return ContentService.createTextOutput(JSON.stringify(settings)).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    Logger.log(`doGet Error: ${error.toString()} - Stack: ${error.stack}`);
    return ContentService.createTextOutput(JSON.stringify({ error: `Failed to retrieve settings: ${error.message}` }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handles POST requests to log a new visitor.
 * Updated to:
 * 1. Handle BOTH raw JSON body (from Django) and form-encoded payload (from Node.js)
 * 2. Make email optional for Aadhaar-verified visitors
 * 3. Handle different field naming conventions
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  const success = lock.tryLock(30000);
  if (!success) {
    Logger.log('doPost Error: Could not obtain lock.');
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Server is busy, please try again." }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    let data;
    
    // Try to parse data from multiple sources
    // 1. Raw JSON body (Django sends this way)
    if (e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
        Logger.log("Parsed from raw JSON body");
      } catch (jsonError) {
        Logger.log("Failed to parse raw JSON: " + jsonError);
      }
    }
    
    // 2. Form-encoded payload (Node.js sends this way)
    if (!data && e.parameter && e.parameter.payload) {
      try {
        data = JSON.parse(e.parameter.payload);
        Logger.log("Parsed from form-encoded payload");
      } catch (payloadError) {
        Logger.log("Failed to parse payload: " + payloadError);
      }
    }
    
    // 3. Direct parameters (fallback)
    if (!data && e.parameter) {
      data = e.parameter;
      Logger.log("Using direct parameters");
    }
    
    if (!data) {
      throw new Error("No valid data received");
    }
    
    Logger.log("Received data: " + JSON.stringify(data));
    
    // Normalize field names (handle both camelCase from Django and original format)
    const normalizedData = {
      id: data.id || data.txnId || generateUUID(),
      name: data.name || data.visitorName || '',
      email: data.email || data.visitorEmail || '',
      company: data.company || data.companyName || '',
      designation: data.designation || data.visitorDesignation || '',
      mobileNumber: data.mobileNumber || data.mobile || data.visitorMobile || '',
      purpose: data.purpose || '',
      host: data.host || data.hostName || '',
      hostEmail: data.hostEmail || '',
      branchLocation: data.branchLocation || data.branchName || '',
      verifiedViaAadhaar: data.verifiedViaAadhaar === true || data.verifiedViaAadhaar === "true",
      checkInTime: data.checkInTime || data.timestamp || new Date().toISOString()
    };
    
    Logger.log("Normalized data: " + JSON.stringify(normalizedData));
    
    // Validate required fields - be lenient, at minimum need a name
    if (!normalizedData.name || normalizedData.name.trim() === '') {
      throw new Error('Missing required field: name');
    }
    
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, VISITORS_SHEET_NAME, VISITORS_HEADERS);

    // Check if VerifiedViaAadhaar column exists, if not add it
    const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (!existingHeaders.includes("VerifiedViaAadhaar")) {
      const newColIndex = sheet.getLastColumn() + 1;
      sheet.getRange(1, newColIndex).setValue("VerifiedViaAadhaar").setFontWeight("bold");
    }

    const newRow = VISITORS_HEADERS.map(header => {
        switch(header) {
            case "Timestamp": return new Date();
            case "VisitorID": return normalizedData.id;
            case "Name": return normalizedData.name;
            case "Email": return normalizedData.email;
            case "Company": return normalizedData.company;
            case "Designation": return normalizedData.designation;
            case "MobileNumber": return normalizedData.mobileNumber;
            case "Purpose": return normalizedData.purpose;
            case "Host": return normalizedData.host;
            case "HostEmail": return normalizedData.hostEmail;
            case "BranchLocation": return normalizedData.branchLocation;
            case "VerifiedViaAadhaar": return normalizedData.verifiedViaAadhaar ? "Yes" : "No";
            default: return '';
        }
    });

    // 1. ALWAYS append to the main sheet
    sheet.appendRow(newRow);
    Logger.log("Row appended to main sheet");

    // 2. CONDITIONALLY append to the special sheet if the host email matches
    if (normalizedData.hostEmail && SPECIAL_HOST_EMAILS.includes(normalizedData.hostEmail.toLowerCase().trim())) {
      try {
        if (SPECIAL_SHEET_ID && SPECIAL_SHEET_ID !== "YOUR_SPECIAL_SHEET_ID_HERE") {
          const specialSpreadsheet = SpreadsheetApp.openById(SPECIAL_SHEET_ID);
          const specialSheet = getOrCreateSheet(specialSpreadsheet, SPECIAL_SHEET_NAME, VISITORS_HEADERS);
          specialSheet.appendRow(newRow);
          Logger.log(`Successfully logged visitor for ${normalizedData.hostEmail} to special sheet.`);
        }
      } catch (specialSheetError) {
        Logger.log(`doPost Special Sheet Error: Failed to write to special sheet. Error: ${specialSheetError.toString()}`);
      }
    }
    
    sheet.autoResizeColumn(3); // Name
    sheet.autoResizeColumn(5); // Company
    sheet.autoResizeColumn(8); // Purpose
    
    // Send email notification
    if (normalizedData.hostEmail && normalizedData.hostEmail.trim() !== '') {
      sendCheckInEmail(normalizedData);
    }
    
    Logger.log("Success! Visitor logged: " + normalizedData.name);
    
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "success", 
      message: "Visitor logged successfully",
      visitorId: normalizedData.id,
      visitorName: normalizedData.name
    }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    Logger.log(`doPost Error: ${error.toString()} - Stack: ${error.stack}`);
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: `Server-side error: ${error.message}` }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Generates a simple UUID for visitor ID
 */
function generateUUID() {
  return 'visitor_' + new Date().getTime() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Sends a formatted HTML email to the host.
 */
function sendCheckInEmail(data) {
  const recipient = data.hostEmail;
  if(!recipient) return;

  const isAadhaarVerified = data.verifiedViaAadhaar === true;
  const verificationBadge = isAadhaarVerified ? "✓ Aadhaar Verified" : "Manual Check-in";
  
  const subject = `${isAadhaarVerified ? '🔐 ' : ''}Visitor Arrival: ${data.name} at ${data.branchLocation}`;
  const htmlBody = createEmailHtmlBody(data, isAadhaarVerified);
  
  try {
    MailApp.sendEmail({
      to: recipient,
      subject: subject,
      htmlBody: htmlBody,
      name: "MCCIA Visitor Management"
    });
    Logger.log(`Email sent to ${recipient} for visitor ${data.name}`);
  } catch (error) {
    Logger.log(`Failed to send email to ${recipient}: ${error.toString()}`);
  }
}

/**
 * Creates a professional HTML email body with Aadhaar verification badge.
 */
function createEmailHtmlBody(data, isAadhaarVerified) {
  const checkInTime = data.checkInTime 
    ? Utilities.formatDate(new Date(data.checkInTime), Session.getScriptTimeZone(), "dd MMM yyyy, hh:mm a")
    : Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd MMM yyyy, hh:mm a");
  
  const verificationBadge = isAadhaarVerified 
    ? `<div style="display: inline-block; background: linear-gradient(135deg, #10b981, #34d399); color: white; padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; margin-bottom: 15px;">
         ✓ AADHAAR VERIFIED
       </div>`
    : `<div style="display: inline-block; background: #f59e0b; color: white; padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; margin-bottom: 15px;">
         Manual Check-in
       </div>`;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: 'Segoe UI', Arial, sans-serif; font-size: 14px; color: #333; line-height: 1.6; margin: 0; padding: 0; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 20px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1e3a5f, #2563eb); padding: 30px 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">Visitor Arrival</h1>
          <p style="color: rgba(255,255,255,0.8); margin: 10px 0 0 0; font-size: 14px;">MCCIA ${data.branchLocation}</p>
        </div>
        
        <!-- Body -->
        <div style="padding: 30px;">
          ${verificationBadge}
          
          <p style="margin: 0 0 20px 0;">Dear <strong>${data.host}</strong>,</p>
          <p style="margin: 0 0 25px 0;">A visitor has arrived to meet you:</p>
          
          <!-- Visitor Card -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin-bottom: 25px;">
            <div style="display: flex; align-items: center; margin-bottom: 15px;">
              <div style="width: 50px; height: 50px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px; font-weight: bold;">
                ${data.name.charAt(0).toUpperCase()}
              </div>
              <div style="margin-left: 15px;">
                <h2 style="margin: 0; font-size: 18px; color: #1e293b;">${data.name}</h2>
                ${data.company ? `<p style="margin: 2px 0 0 0; color: #64748b; font-size: 13px;">${data.company}</p>` : ''}
              </div>
            </div>
            
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              ${data.mobileNumber ? `
              <tr>
                <td style="padding: 8px 0; color: #64748b; width: 100px;">📱 Mobile:</td>
                <td style="padding: 8px 0; font-weight: 500;"><a href="tel:${data.mobileNumber}" style="color: #2563eb; text-decoration: none;">${data.mobileNumber}</a></td>
              </tr>` : ''}
              ${data.email ? `
              <tr>
                <td style="padding: 8px 0; color: #64748b;">📧 Email:</td>
                <td style="padding: 8px 0;"><a href="mailto:${data.email}" style="color: #2563eb; text-decoration: none;">${data.email}</a></td>
              </tr>` : ''}
              <tr>
                <td style="padding: 8px 0; color: #64748b;">📋 Purpose:</td>
                <td style="padding: 8px 0; font-weight: 500;">${data.purpose}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b;">🕐 Time:</td>
                <td style="padding: 8px 0;">${checkInTime}</td>
              </tr>
            </table>
          </div>
          
          <p style="margin: 0; color: #64748b; font-size: 12px; text-align: center;">
            Please proceed to the reception to meet your visitor.
          </p>
        </div>
        
        <!-- Footer -->
        <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0; font-size: 11px; color: #94a3b8;">
            This is an automated notification from MCCIA Visitor Management System
          </p>
        </div>
      </div>
    </body>
    </html>`;
}

/**
 * Test function - run this to verify email template
 */
function testEmailTemplate() {
  const testData = {
    name: "Rahul Kumar",
    email: "rahul@example.com",
    company: "Tech Solutions Pvt Ltd",
    mobileNumber: "9876543210",
    purpose: "Business Meeting",
    host: "Ismail Patel",
    hostEmail: "ismail.fellow@mcciapune.com", // Change to your email for testing
    branchLocation: "Senapati Bapat Road",
    checkInTime: new Date().toISOString(),
    verifiedViaAadhaar: true
  };
  
  sendCheckInEmail(testData);
  Logger.log("Test email sent!");
}
