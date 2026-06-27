const SPREADSHEET_ID = "1sKQ2nscXmgj9y_d7xroECWUhY3iWxmAaO5-5_15OAFo";
const SHEET_NAME = "Interviews";

function getSheet() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    var headers = ["id", "날짜", "이름", "국가", "국가코드", "국기",
                   "언어", "거주지역", "주식", "인사말",
                   "나라 종교", "본인 종교", "한국인 여행 꿀팁"];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
         .setFontWeight("bold")
         .setBackground("#1a2744")
         .setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet(e) {
  try {
    var sheet = getSheet();
    var data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return out({ success: true, data: [] });
    }
    var headers = data[0];
    var rows = [];
    for (var i = 1; i < data.length; i++) {
      var obj = {};
      for (var j = 0; j < headers.length; j++) {
        obj[headers[j]] = data[i][j];
      }
      rows.push(obj);
    }
    return out({ success: true, data: rows });
  } catch (err) {
    return out({ success: false, error: err.message });
  }
}

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    var sheet = getSheet();

    if (p._action === "delete") {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(p.id)) {
          sheet.deleteRow(i + 1);
          break;
        }
      }
      return out({ success: true });
    }

    if (p._action === "update") {
      var rows2 = sheet.getDataRange().getValues();
      for (var i2 = 1; i2 < rows2.length; i2++) {
        if (String(rows2[i2][0]) === String(p.id)) {
          var r = i2 + 1;
          var dateStr = p.date ? new Date(p.date).toLocaleDateString("ko-KR") : String(rows2[i2][1]);
          sheet.getRange(r, 2).setValue(dateStr);
          sheet.getRange(r, 3).setValue(p.name || "");
          sheet.getRange(r, 4).setValue(p.country || "");
          sheet.getRange(r, 5).setValue(p.code || "");
          sheet.getRange(r, 6).setValue(p.flag || "");
          sheet.getRange(r, 7).setValue(p.language || "");
          sheet.getRange(r, 8).setValue(p.region || "");
          sheet.getRange(r, 9).setValue(p.food || "");
          sheet.getRange(r, 10).setValue(p.greeting || "");
          sheet.getRange(r, 11).setValue(p.countryReligion || "");
          sheet.getRange(r, 12).setValue(p.personalReligion || "");
          sheet.getRange(r, 13).setValue(p.travelTips || "");
          break;
        }
      }
      return out({ success: true });
    }

    // 새 항목 추가
    var dateStr2 = p.date ? new Date(p.date).toLocaleDateString("ko-KR") : "";
    sheet.appendRow([
      p.id || "",
      dateStr2,
      p.name || "",
      p.country || "",
      p.code || "",
      p.flag || "",
      p.language || "",
      p.region || "",
      p.food || "",
      p.greeting || "",
      p.countryReligion || "",
      p.personalReligion || "",
      p.travelTips || ""
    ]);
    return out({ success: true });

  } catch (err) {
    return out({ success: false, error: err.message });
  }
}

function out(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
