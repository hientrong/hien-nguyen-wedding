/**
 * ============================================================================
 * GOOGLE APPS SCRIPT BACKEND - THIỆP CƯỚI ONLINE
 * ============================================================================
 * Kết nối với Google Sheets - 1 tab duy nhất tên: `KhachMoi`
 *
 * Cấu trúc 11 cột (Hàng 1 là tiêu đề):
 *  A (1): MaKhach           - Mã định danh duy nhất 8 ký tự (tự sinh khi nhập tên)
 *  B (2): XungHo_Ten        - Tên hiển thị trên thiệp (VD: Anh Minh & Gia đình)
 *  C (3): Nha               - Dropdown: 'NhaTrai' hoặc 'NhaGai'
 *  D (4): LinkThiep         - Tự sinh: ${BASE_URL}/?c=${MaKhach}
 *  E (5): TrangThaiRSVP     - 'Sẽ tham dự' / 'Không tham dự' (hoặc để trống)
 *  F (6): SoNguoi           - Số lượng người tham dự (số nguyên)
 *  G (7): LoiChuc           - Lời chúc của khách
 *  H (8): ThoiGianCapNhat   - Thời điểm gửi/cập nhật (dd/MM/yyyy HH:mm:ss, GMT+7)
 *  I (9): HienThiLoiChuc    - Checkbox TRUE / FALSE (kiểm duyệt hiển thị Sổ lưu bút)
 *  J (10): LoaiThiep        - Dropdown: 'DinhHon' hoặc 'ThanhHon' (tự điền theo ngày hiện tại)
 *  K (11): TinNhanMoi       - Tự động sinh tin nhắn mời tự nhiên kèm link thiệp mời online
 *
 * SCRIPT PROPERTIES (Project Settings -> Script Properties):
 * - `API_SECRET`: Chuỗi bí mật xác thực API (KHÔNG hardcode trong code).
 * - `BASE_URL`  : Domain web thiệp cưới (VD: https://hientrong.github.io/hien-nguyen-wedding).
 * ============================================================================
 */

var SHEET_NAME = 'KhachMoi';
var DEFAULT_BASE_URL = 'https://hientrong.github.io/hien-nguyen-wedding';
var BASE_URL = getBaseUrl_();
// Dải số nguyên Base36 đúng 8 ký tự (tương đương =BASE(RANDBETWEEN(78364164096; 2821109907455); 36))
var CODE_MIN_BASE36 = 78364164096;
var CODE_MAX_BASE36 = 2821109907455;
var UI_SETUP_MAX_ROW = 501;

var TIMEZONE = 'GMT+7';
var DATE_FORMAT = 'dd/MM/yyyy HH:mm:ss';
var RATE_LIMIT_SECONDS = 30;
var LOCK_TIMEOUT_MS = 10000;
var MAX_WISH_LENGTH = 500;
// Mốc chuyển tự động từ Lễ Đính Hôn sang Lễ Thành Hôn (theo GMT+7)
var EVENT_TYPE_SWITCH_ISO = '2027-01-16T00:00:00+07:00';
var TOTAL_COLS = 11;

// Chỉ số cột (0-based cho mảng getValues)
var COL = {
  MA_KHACH: 0,
  XUNG_HO_TEN: 1,
  NHA: 2,
  LINK_THIEP: 3,
  TRANG_THAI_RSVP: 4,
  SO_NGUOI: 5,
  LOI_CHUC: 6,
  THOI_GIAN_CAP_NHAT: 7,
  HIEN_THI_LOI_CHUC: 8,
  LOAI_THIEP: 9,
  TIN_NHAN_MOI: 10,
};

/* ============================================================================
 * MENU TIỆN ÍCH, CÀI ĐẶT UI & TỰ ĐỘNG SINH MÃ / LINK TRÊN GOOGLE SHEETS
 * ============================================================================ */

/**
 * Tạo menu tùy chỉnh "Thiệp Cưới" trên thanh công cụ Google Sheets khi mở file.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Thiệp Cưới')
    .addItem('Cài đặt Dropdown & Checkbox', 'setupSheetUI')
    .addItem('Tạo mã & Link cho các dòng còn trống', 'generateMissingCodesAndLinks')
    .addItem('Cập nhật lại toàn bộ Tin nhắn mời (Cột K)', 'regenerateAllInviteMessages')
    .addToUi();
}

/**
 * Cấu hình giao diện nhập liệu nhanh trên tab `KhachMoi`:
 * - Cột C (C2:C501): Dropdown chỉ cho phép chọn 'NhaTrai' hoặc 'NhaGai'
 * - Cột I (I2:I501): Checkbox kiểm duyệt hiển thị lời chúc
 * - Cột J (J1 + J2:J501): Tiêu đề 'LoaiThiep' + Dropdown 'DinhHon' / 'ThanhHon'
 * - Cột K (K1 + K2:K501): Tiêu đề 'TinNhanMoi' + chế độ hiển thị CLIP (giữ gọn hàng, copy đủ nội dung)
 */
function setupSheetUI() {
  var sheet = getGuestSheet_();
  var numRows = UI_SETUP_MAX_ROW - 1; // 500 dòng: hàng 2 -> hàng 501

  // 1. Dropdown cho cột C (C2:C501)
  var sideRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['NhaTrai', 'NhaGai'], true)
    .setAllowInvalid(false)
    .setHelpText('Vui lòng chọn "NhaTrai" hoặc "NhaGai".')
    .build();
  sheet.getRange(2, COL.NHA + 1, numRows, 1).setDataValidation(sideRule);

  // 2. Checkbox cho cột I (I2:I501)
  sheet.getRange(2, COL.HIEN_THI_LOI_CHUC + 1, numRows, 1).insertCheckboxes();

  // 3. Tự động điền tiêu đề J1 = 'LoaiThiep' nếu đang trống
  var headerCellJ1 = sheet.getRange(1, COL.LOAI_THIEP + 1);
  if (!String(headerCellJ1.getValue() == null ? '' : headerCellJ1.getValue()).trim()) {
    headerCellJ1.setValue('LoaiThiep');
  }

  // 4. Dropdown cho cột J (J2:J501): 'DinhHon' hoặc 'ThanhHon'
  var eventTypeRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['DinhHon', 'ThanhHon'], true)
    .setAllowInvalid(false)
    .setHelpText('Vui lòng chọn "DinhHon" hoặc "ThanhHon".')
    .build();
  sheet.getRange(2, COL.LOAI_THIEP + 1, numRows, 1).setDataValidation(eventTypeRule);

  // 5. Tự động điền tiêu đề K1 = 'TinNhanMoi' nếu đang trống & bật WrapStrategy.CLIP cho K2:K501
  var headerCellK1 = sheet.getRange(1, COL.TIN_NHAN_MOI + 1);
  if (!String(headerCellK1.getValue() == null ? '' : headerCellK1.getValue()).trim()) {
    headerCellK1.setValue('TinNhanMoi');
  }
  sheet
    .getRange(2, COL.TIN_NHAN_MOI + 1, numRows, 1)
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);

  SpreadsheetApp.getUi().alert(
    'Đã cài đặt xong Dropdown Nha (C2:C501), Checkbox (I2:I501), Dropdown LoaiThiep (J2:J501) và định dạng TinNhanMoi (K2:K501) trên tab "' +
      SHEET_NAME +
      '"!'
  );
}

/**
 * Tự động sinh MaKhach (8 ký tự), LinkThiep, HienThiLoiChuc, LoaiThiep và TinNhanMoi
 * khi chỉnh sửa cột B (XungHo_Ten), C (Nha), D (LinkThiep) hoặc J (LoaiThiep)
 * từ hàng 2 trở đi trên tab `KhachMoi` (hỗ trợ cả copy-paste / kéo nhiều dòng).
 */
function onEdit(e) {
  try {
    if (!e || !e.range) return;

    var sheet = e.range.getSheet();
    if (!sheet || sheet.getName() !== SHEET_NAME) return;

    var startCol = e.range.getColumn();
    var endCol = startCol + e.range.getNumColumns() - 1;
    var watchedCols = [
      COL.XUNG_HO_TEN + 1, // Cột B = 2
      COL.NHA + 1,         // Cột C = 3
      COL.LINK_THIEP + 1,  // Cột D = 4
      COL.LOAI_THIEP + 1,  // Cột J = 10
    ];

    var touchesWatchedCol = false;
    for (var w = 0; w < watchedCols.length; w++) {
      if (watchedCols[w] >= startCol && watchedCols[w] <= endCol) {
        touchesWatchedCol = true;
        break;
      }
    }
    if (!touchesWatchedCol) return;

    var rawStartRow = e.range.getRow();
    var rawEndRow = rawStartRow + e.range.getNumRows() - 1;
    if (rawEndRow < 2) return;

    var startRow = Math.max(2, rawStartRow);
    var numRows = rawEndRow - startRow + 1;

    fillGuestRows_(sheet, startRow, numRows, { forceUpdateMessage: true });
  } catch (err) {
    // Không làm gián đoạn thao tác gõ của người dùng trên Sheet
    Logger.log('onEdit error: ' + (err && err.message ? err.message : err));
  }
}

/**
 * Quét toàn bộ tab `KhachMoi` và điền hàng loạt mã khách, link thiệp, loại thiệp
 * cùng tin nhắn mời (cột K) cho các dòng có tên ở cột B nhưng còn thiếu dữ liệu.
 */
function generateMissingCodesAndLinks() {
  var sheet = getGuestSheet_();
  var lastRow = sheet.getLastRow();
  var ui = SpreadsheetApp.getUi();

  if (lastRow < 2) {
    ui.alert('Chưa có dữ liệu khách mời nào ở hàng 2 trở đi.');
    return;
  }

  var updatedCount = fillGuestRows_(sheet, 2, lastRow - 1, { forceUpdateMessage: false });
  if (updatedCount > 0) {
    ui.alert('Đã tạo mã, link thiệp & tin nhắn mời thành công cho ' + updatedCount + ' dòng.');
  } else {
    ui.alert('Tất cả các dòng có tên khách đều đã có đủ mã, link thiệp và tin nhắn mời.');
  }
}

/**
 * Sinh và cập nhật lại toàn bộ Tin nhắn mời (cột K) cho tất cả các dòng đang có trong tab `KhachMoi`
 * (tự động điền mã/link/loại thiệp nếu dòng đó còn thiếu).
 */
function regenerateAllInviteMessages() {
  var sheet = getGuestSheet_();
  var lastRow = sheet.getLastRow();
  var ui = SpreadsheetApp.getUi();

  if (lastRow < 2) {
    ui.alert('Chưa có dữ liệu khách mời nào ở hàng 2 trở đi.');
    return;
  }

  var numRows = lastRow - 1;

  // Đảm bảo tiêu đề K1 và chế độ CLIP trên cột K được áp dụng gọn đẹp
  var headerCellK1 = sheet.getRange(1, COL.TIN_NHAN_MOI + 1);
  if (!String(headerCellK1.getValue() == null ? '' : headerCellK1.getValue()).trim()) {
    headerCellK1.setValue('TinNhanMoi');
  }

  var updatedCount = fillGuestRows_(sheet, 2, numRows, { forceUpdateMessage: true });
  sheet
    .getRange(2, COL.TIN_NHAN_MOI + 1, numRows, 1)
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);

  if (updatedCount > 0) {
    ui.alert('Đã cập nhật lại Tin nhắn mời (Cột K) cho ' + updatedCount + ' dòng.');
  } else {
    ui.alert('Toàn bộ Tin nhắn mời (Cột K) đã khớp mới nhất.');
  }
}

/**
 * Điền hàng loạt MaKhach (cột A), LinkThiep (cột D), HienThiLoiChuc (cột I),
 * LoaiThiep (cột J) và TinNhanMoi (cột K) cho dải dòng [startRow .. startRow + numRows - 1]
 * mà không ghi đè mã/link/loại thiệp đã có.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {number} startRow
 * @param {number} numRows
 * @param {{ forceUpdateMessage?: boolean }} [options]
 */
function fillGuestRows_(sheet, startRow, numRows, options) {
  if (numRows <= 0) return 0;

  var forceUpdateMessage = Boolean(options && options.forceUpdateMessage);
  var baseUrl = getBaseUrl_();
  var defaultEventType = getDefaultEventType_();
  var existingCodes = getExistingCodeMap_(sheet);

  var rows = sheet.getRange(startRow, 1, numRows, TOTAL_COLS).getValues();
  var colAValues = [];
  var colDValues = [];
  var colIValues = [];
  var colJValues = [];
  var colKValues = [];

  var anyAUpdated = false;
  var anyDUpdated = false;
  var anyIUpdated = false;
  var anyJUpdated = false;
  var anyKUpdated = false;
  var updatedRowCount = 0;

  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var guestName = String(row[COL.XUNG_HO_TEN] == null ? '' : row[COL.XUNG_HO_TEN]).trim();
    var currentCode = String(row[COL.MA_KHACH] == null ? '' : row[COL.MA_KHACH]).trim();
    var currentSide = String(row[COL.NHA] == null ? '' : row[COL.NHA]).trim();
    var currentLink = String(row[COL.LINK_THIEP] == null ? '' : row[COL.LINK_THIEP]).trim();
    var currentShow = row[COL.HIEN_THI_LOI_CHUC];
    var currentEventType = String(row[COL.LOAI_THIEP] == null ? '' : row[COL.LOAI_THIEP]).trim();
    var currentMessage = String(row[COL.TIN_NHAN_MOI] == null ? '' : row[COL.TIN_NHAN_MOI]);

    var nextCode = currentCode;
    var nextLink = currentLink;
    var nextShow = currentShow;
    var nextEventType = currentEventType;
    var nextMessage = currentMessage;
    var rowChanged = false;

    if (guestName) {
      var codeWasEmpty = !currentCode;

      // 1. Cột A (MaKhach): Chỉ sinh mới nếu đang trống, không ghi đè mã cũ
      if (codeWasEmpty) {
        nextCode = generateUniqueCode_(existingCodes);
        existingCodes[normalizeCode_(nextCode)] = true;
        anyAUpdated = true;
        rowChanged = true;
      }

      // 2. Cột D (LinkThiep): Chỉ điền nếu đang trống
      if (!currentLink && nextCode) {
        nextLink = baseUrl + '/?c=' + nextCode;
        anyDUpdated = true;
        rowChanged = true;
      }

      // 3. Cột I (HienThiLoiChuc): Điền true nếu ô đang trống (hoặc dòng mới tạo có checkbox mặc định false)
      var isShowBlank =
        currentShow === '' || currentShow === null || currentShow === undefined;
      if (isShowBlank || (codeWasEmpty && currentShow === false)) {
        nextShow = true;
        anyIUpdated = true;
        rowChanged = true;
      }

      // 4. Cột J (LoaiThiep): Chỉ tự động điền mặc định theo ngày hiện tại nếu đang trống
      if (!currentEventType) {
        nextEventType = defaultEventType;
        anyJUpdated = true;
        rowChanged = true;
      }

      // 5. Cột K (TinNhanMoi): Tự động sinh tin nhắn mời kèm link thiệp
      var shouldUpdateMessage = forceUpdateMessage || !currentMessage.trim();
      if (shouldUpdateMessage) {
        var resolvedEventType = normalizeEventType_(nextEventType, true);
        var generatedMessage = buildInviteMessage_(
          guestName,
          currentSide,
          nextLink,
          resolvedEventType
        );
        if (generatedMessage !== currentMessage) {
          nextMessage = generatedMessage;
          anyKUpdated = true;
          rowChanged = true;
        }
      }
    } else if (currentMessage !== '') {
      // Nếu xóa trắng tên ở cột B -> tự động xóa trống cột K tương ứng
      nextMessage = '';
      anyKUpdated = true;
      rowChanged = true;
    }

    if (rowChanged) {
      updatedRowCount++;
    }

    colAValues.push([nextCode]);
    colDValues.push([nextLink]);
    colIValues.push([nextShow]);
    colJValues.push([nextEventType]);
    colKValues.push([nextMessage]);
  }

  // Ghi theo batch từng cột để đạt tốc độ cao khi copy-paste nhiều dòng
  if (anyAUpdated) {
    sheet.getRange(startRow, COL.MA_KHACH + 1, numRows, 1).setValues(colAValues);
  }
  if (anyDUpdated) {
    sheet.getRange(startRow, COL.LINK_THIEP + 1, numRows, 1).setValues(colDValues);
  }
  if (anyIUpdated) {
    sheet.getRange(startRow, COL.HIEN_THI_LOI_CHUC + 1, numRows, 1).setValues(colIValues);
  }
  if (anyJUpdated) {
    sheet.getRange(startRow, COL.LOAI_THIEP + 1, numRows, 1).setValues(colJValues);
  }
  if (anyKUpdated) {
    sheet.getRange(startRow, COL.TIN_NHAN_MOI + 1, numRows, 1).setValues(colKValues);
  }

  return updatedRowCount;
}

/**
 * Nhận diện cách xưng hô tự nhiên từ tiền tố của `XungHo_Ten` (không phân biệt hoa/thường).
 *
 * @param {string} guestName
 * @param {string} side
 * @returns {{ group: 'senior' | 'junior' | 'elder' | 'teacher' | 'peer', callWord: string, selfWord: string, selfWordCap: string }}
 */
function detectSalutation_(guestName, side) {
  var name = String(guestName || '').trim();
  var normalizedSide = normalizeSide_(side);

  // 1. Anh / Chị (hỗ trợ cả "Anh chị ...", "Anh/Chị ...", "Anh ...", "Chị ...")
  if (/^anh\s*(?:[\/&]\s*|\s+)chị(?:$|[\s,.–—-])/i.test(name)) {
    return { group: 'senior', callWord: 'anh chị', selfWord: 'em', selfWordCap: 'Em' };
  }
  if (/^anh(?:$|[\s,&\/.–—-])/i.test(name)) {
    return { group: 'senior', callWord: 'anh', selfWord: 'em', selfWordCap: 'Em' };
  }
  if (/^chị(?:$|[\s,&\/.–—-])/i.test(name)) {
    return { group: 'senior', callWord: 'chị', selfWord: 'em', selfWordCap: 'Em' };
  }

  // 2. Em (xưng 'chị' nếu Nha === 'NhaGai', mặc định / NhaTrai xưng 'anh')
  if (/^em(?:$|[\s,&\/.–—-])/i.test(name)) {
    var selfWord = normalizedSide === 'NhaGai' ? 'chị' : 'anh';
    var selfWordCap = selfWord === 'chị' ? 'Chị' : 'Anh';
    return { group: 'junior', callWord: 'em', selfWord: selfWord, selfWordCap: selfWordCap };
  }

  // 3. Thầy (hỗ trợ cả "Thầy cô ..." và "Thầy ...")
  if (/^thầy\s*(?:[\/&]\s*|\s+)cô(?:$|[\s,.–—-])/i.test(name)) {
    return { group: 'teacher', callWord: 'thầy cô', selfWord: 'em', selfWordCap: 'Em' };
  }
  if (/^thầy(?:$|[\s,&\/.–—-])/i.test(name)) {
    return { group: 'teacher', callWord: 'thầy', selfWord: 'em', selfWordCap: 'Em' };
  }

  // 4. Cô / Chú / Bác / Dì / Cậu / Mợ / Ông / Bà (ưu tiên cặp vai vế phổ biến trước)
  var compoundElders = [
    { re: /^cô\s*(?:[\/&]\s*|\s+)chú(?:$|[\s,.–—-])/i, callWord: 'cô chú' },
    { re: /^chú\s*(?:[\/&]\s*|\s+)thím(?:$|[\s,.–—-])/i, callWord: 'chú thím' },
    { re: /^cậu\s*(?:[\/&]\s*|\s+)mợ(?:$|[\s,.–—-])/i, callWord: 'cậu mợ' },
    { re: /^ông\s*(?:[\/&]\s*|\s+)bà(?:$|[\s,.–—-])/i, callWord: 'ông bà' },
    { re: /^dì\s*(?:[\/&]\s*|\s+)dượng(?:$|[\s,.–—-])/i, callWord: 'dì dượng' },
  ];
  for (var c = 0; c < compoundElders.length; c++) {
    if (compoundElders[c].re.test(name)) {
      return {
        group: 'elder',
        callWord: compoundElders[c].callWord,
        selfWord: 'con',
        selfWordCap: 'Con',
      };
    }
  }

  var singleElders = ['cô', 'chú', 'bác', 'dì', 'cậu', 'mợ', 'ông', 'bà'];
  for (var eIdx = 0; eIdx < singleElders.length; eIdx++) {
    var title = singleElders[eIdx];
    var elderRe = new RegExp('^' + title + '(?:$|[\\s,&\\/.–—-])', 'i');
    if (elderRe.test(name)) {
      return {
        group: 'elder',
        callWord: title,
        selfWord: 'con',
        selfWordCap: 'Con',
      };
    }
  }

  // 5. Bạn / mặc định (nếu bắt đầu bằng "bạn" thì gọi lại là "bạn", ngược lại gọi trực tiếp tên)
  var peerCall = /^bạn(?:$|[\s,&\/.–—-])/i.test(name) ? 'bạn' : name;
  return {
    group: 'peer',
    callWord: peerCall,
    selfWord: 'mình',
    selfWordCap: 'Mình',
  };
}

/**
 * Sinh đoạn tin nhắn mời tự nhiên, gần gũi kèm link thiệp mời online.
 *
 * @param {string} guestName
 * @param {string} side
 * @param {string} link
 * @param {string} eventType
 * @returns {string}
 */
function buildInviteMessage_(guestName, side, link, eventType) {
  var cleanName = String(guestName == null ? '' : guestName).trim();
  var cleanLink = String(link == null ? '' : link).trim();
  if (!cleanName || !cleanLink) {
    return '';
  }

  var normalizedEventType = normalizeEventType_(eventType, true);
  var normalizedSide = normalizeSide_(side);
  var sal = detectSalutation_(cleanName, normalizedSide);

  if (normalizedEventType === 'DinhHon') {
    if (sal.group === 'senior' || sal.group === 'teacher') {
      return (
        'Em chào ' +
        cleanName +
        ' ạ. Thứ 7 ngày 16/01/2027 tới đây tụi em có làm Lễ Đính Hôn. Em gửi ' +
        sal.callWord +
        ' thiệp mời online, mong ' +
        sal.callWord +
        ' sắp xếp thời gian ghé chung vui cùng gia đình em nhé ạ!\n' +
        cleanLink
      );
    }

    if (sal.group === 'junior') {
      return (
        'Chào ' +
        cleanName +
        ' nhé. Thứ 7 ngày 16/01/2027 tới đây ' +
        sal.selfWord +
        ' có làm Lễ Đính Hôn. ' +
        sal.selfWordCap +
        ' gửi em thiệp mời online, sắp xếp thời gian ghé chung vui với tụi ' +
        sal.selfWord +
        ' cho vui nhé!\n' +
        cleanLink
      );
    }

    if (sal.group === 'elder') {
      return (
        'Con chào ' +
        cleanName +
        ' ạ. Thứ 7 ngày 16/01/2027 tới đây tụi con làm Lễ Đính Hôn. Con xin gửi ' +
        sal.callWord +
        ' thiệp mời online, mong ' +
        sal.callWord +
        ' sắp xếp thời gian ghé chung vui cùng gia đình con ạ!\n' +
        cleanLink
      );
    }

    return (
      'Chào ' +
      cleanName +
      ' nha. Thứ 7 ngày 16/01/2027 tới đây tụi mình làm Lễ Đính Hôn. Mình gửi ' +
      sal.callWord +
      ' thiệp mời online, rảnh thì sắp xếp ghé chung vui với tụi mình nha!\n' +
      cleanLink
    );
  }

  // LoaiThiep === 'ThanhHon'
  var isBrideSide = normalizedSide === 'NhaGai';
  var eventDateText = isBrideSide ? 'Thứ 6 ngày 16/04/2027' : 'Thứ 7 ngày 17/04/2027';
  var eventNameText = isBrideSide ? 'Lễ Vu Quy' : 'Lễ Thành Hôn';

  if (sal.group === 'senior' || sal.group === 'teacher') {
    return (
      'Em chào ' +
      cleanName +
      ' ạ. ' +
      eventDateText +
      ' này tụi em tổ chức ' +
      eventNameText +
      '. Em gửi ' +
      sal.callWord +
      ' thiệp mời online, rất mong ' +
      sal.callWord +
      ' sắp xếp thời gian đến chung vui cùng vợ chồng em nhé ạ!\n' +
      cleanLink
    );
  }

  if (sal.group === 'junior') {
    return (
      'Chào ' +
      cleanName +
      ' nhé. ' +
      eventDateText +
      ' này ' +
      sal.selfWord +
      ' tổ chức ' +
      eventNameText +
      '. ' +
      sal.selfWordCap +
      ' gửi em thiệp mời online, sắp xếp thời gian đến chung vui với vợ chồng ' +
      sal.selfWord +
      ' cho vui nhé!\n' +
      cleanLink
    );
  }

  if (sal.group === 'elder') {
    return (
      'Con chào ' +
      cleanName +
      ' ạ. ' +
      eventDateText +
      ' này tụi con tổ chức ' +
      eventNameText +
      '. Con xin gửi ' +
      sal.callWord +
      ' thiệp mời online, rất mong ' +
      sal.callWord +
      ' sắp xếp thời gian đến chung vui cùng vợ chồng con ạ!\n' +
      cleanLink
    );
  }

  return (
    'Chào ' +
    cleanName +
    ' nha. ' +
    eventDateText +
    ' này tụi mình tổ chức ' +
    eventNameText +
    '. Mình gửi ' +
    sal.callWord +
    ' thiệp mời online, rảnh thì sắp xếp đến chung vui với vợ chồng mình nha!\n' +
    cleanLink
  );
}

function getBaseUrl_() {
  var configured = '';
  try {
    configured = String(
      PropertiesService.getScriptProperties().getProperty('BASE_URL') || ''
    ).trim();
  } catch (_err) {
    configured = '';
  }
  var url = configured || DEFAULT_BASE_URL;
  return url.replace(/\/+$/, '');
}

function getExistingCodeMap_(sheet) {
  var map = {};
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return map;

  var codes = sheet.getRange(2, COL.MA_KHACH + 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < codes.length; i++) {
    var normalized = normalizeCode_(codes[i][0]);
    if (normalized) {
      map[normalized] = true;
    }
  }
  return map;
}

function generateUniqueCode_(existingCodes) {
  var maxAttempts = 100;
  var range = CODE_MAX_BASE36 - CODE_MIN_BASE36 + 1;
  for (var attempt = 0; attempt < maxAttempts; attempt++) {
    var code = Math.floor(Math.random() * range + CODE_MIN_BASE36)
      .toString(36)
      .toUpperCase();
    if (!existingCodes[code]) {
      return code;
    }
  }
  throw new Error('Không thể sinh mã khách duy nhất sau nhiều lần thử.');
}

/* ============================================================================
 * WEB APP API (doGet & doPost) - GIỮ NGUYÊN BẢO MẬT API_SECRET
 * ============================================================================ */

/**
 * Xử lý GET requests:
 * - ?action=verify&code=<MaKhach>&secret=<KEY>  (hỗ trợ fallback &c= để tương thích ngược)
 * - ?action=wishes&eventType=<DinhHon|ThanhHon>&secret=<KEY>  (eventType tùy chọn để lọc theo loại thiệp)
 */
function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    if (!isAuthorized_(params.secret)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized' });
    }

    var action = String(params.action || '').trim().toLowerCase();

    if (action === 'verify') {
      return handleVerifyGuest_(params.code || params.c);
    }

    if (action === 'wishes') {
      return handleGetWishes_(params.eventType);
    }

    return jsonResponse_({ ok: false, error: 'Invalid action' });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'Internal server error',
      detail: String(err && err.message ? err.message : err),
    });
  }
}

/**
 * Xử lý POST requests (nhận text/plain;charset=utf-8 chứa JSON để tránh CORS preflight):
 * Payload: { secret, code, status, guests, wish }
 */
function doPost(e) {
  try {
    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!rawBody) {
      return jsonResponse_({ ok: false, error: 'Empty request body' });
    }

    var payload;
    try {
      payload = JSON.parse(rawBody);
    } catch (_parseErr) {
      return jsonResponse_({ ok: false, error: 'Invalid JSON payload' });
    }

    if (!payload || !isAuthorized_(payload.secret)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized' });
    }

    var code = normalizeCode_(payload.code);
    if (!code) {
      return jsonResponse_({ ok: false, error: 'Invalid guest code' });
    }

    // 1. Rate Limiting: Mỗi MaKhach chỉ được cập nhật 1 lần mỗi 30 giây
    var cache = CacheService.getScriptCache();
    var rateKey = 'rsvp_rate_' + code;
    if (cache.get(rateKey)) {
      return jsonResponse_({
        ok: false,
        error: 'Bạn vừa gửi cập nhật. Vui lòng đợi 30 giây trước khi gửi lại.',
        retryAfter: RATE_LIMIT_SECONDS,
      });
    }

    // 2. Concurrency Lock: Chờ tối đa 10 giây tránh xung đột khi nhiều khách gửi cùng lúc
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(LOCK_TIMEOUT_MS)) {
      return jsonResponse_({
        ok: false,
        error: 'Hệ thống đang bận, vui lòng thử lại sau giây lát.',
      });
    }

    try {
      var sheet = getGuestSheet_();
      var lastRow = sheet.getLastRow();
      if (lastRow < 2) {
        return jsonResponse_({ ok: false, error: 'Invalid guest code' });
      }

      var data = sheet.getRange(2, 1, lastRow - 1, TOTAL_COLS).getValues();
      var matchedRowIndex = -1; // 0-based trong data
      var matchedRow = null;

      for (var i = 0; i < data.length; i++) {
        if (normalizeCode_(data[i][COL.MA_KHACH]) === code) {
          matchedRowIndex = i;
          matchedRow = data[i];
          break;
        }
      }

      if (matchedRowIndex === -1 || !matchedRow) {
        return jsonResponse_({ ok: false, error: 'Invalid guest code' });
      }

      // Chuẩn hóa trạng thái RSVP & số lượng người đi cùng
      var normalizedStatus = normalizeStatusToApi_(payload.status);
      if (!normalizedStatus) {
        return jsonResponse_({ ok: false, error: 'Invalid RSVP status' });
      }
      var statusLabelForSheet =
        normalizedStatus === 'attending' ? 'Sẽ tham dự' : 'Không tham dự';

      var parsedGuests = parseInt(payload.guests, 10);
      if (isNaN(parsedGuests) || parsedGuests < 0) {
        parsedGuests = normalizedStatus === 'attending' ? 1 : 0;
      }
      var finalGuests =
        normalizedStatus === 'attending'
          ? Math.max(1, Math.min(20, parsedGuests))
          : 0;

      // Chống Formula Injection cho lời chúc
      var rawWish = String(payload.wish == null ? '' : payload.wish)
        .trim()
        .slice(0, MAX_WISH_LENGTH);
      var safeWishForSheet = sanitizeForSheet_(rawWish);

      var nowFormatted = Utilities.formatDate(new Date(), TIMEZONE, DATE_FORMAT);

      // Giữ nguyên giá trị HienThiLoiChuc nếu gia đình đã chủ động đặt TRUE/FALSE;
      // chỉ đặt mặc định true nếu ô đang trống
      var existingShowFlag = matchedRow[COL.HIEN_THI_LOI_CHUC];
      var finalShowFlag =
        existingShowFlag === '' || existingShowFlag === null || existingShowFlag === undefined
          ? true
          : existingShowFlag;

      // Ghi 1 lần vào 5 cột E..I (TrangThaiRSVP, SoNguoi, LoiChuc, ThoiGianCapNhat, HienThiLoiChuc)
      var sheetRowNumber = matchedRowIndex + 2;
      var updateRange = sheet.getRange(sheetRowNumber, COL.TRANG_THAI_RSVP + 1, 1, 5);
      // Đặt định dạng văn bản cho cột ThoiGianCapNhat để giữ nguyên chuỗi dd/MM/yyyy HH:mm:ss
      sheet.getRange(sheetRowNumber, COL.THOI_GIAN_CAP_NHAT + 1).setNumberFormat('@');
      updateRange.setValues([
        [statusLabelForSheet, finalGuests, safeWishForSheet, nowFormatted, finalShowFlag],
      ]);
      SpreadsheetApp.flush();

      // Đặt cờ Rate Limit 30s sau khi ghi thành công
      cache.put(rateKey, '1', RATE_LIMIT_SECONDS);

      return jsonResponse_({
        ok: true,
        guest: {
          code: String(matchedRow[COL.MA_KHACH]).trim(),
          name: String(matchedRow[COL.XUNG_HO_TEN] || '').trim(),
          side: normalizeSide_(matchedRow[COL.NHA]),
          eventType: normalizeEventType_(matchedRow[COL.LOAI_THIEP], true),
          status: normalizedStatus,
          guests: finalGuests,
          wish: rawWish,
          updatedAt: nowFormatted,
        },
      });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'Internal server error',
      detail: String(err && err.message ? err.message : err),
    });
  }
}

/* ============================================================================
 * HANDLERS CHO DO_GET
 * ============================================================================ */

function handleVerifyGuest_(rawCode) {
  var code = normalizeCode_(rawCode);
  if (!code) {
    return jsonResponse_({ ok: false, error: 'Invalid guest code' });
  }

  var sheet = getGuestSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return jsonResponse_({ ok: false, error: 'Invalid guest code' });
  }

  var data = sheet.getRange(2, 1, lastRow - 1, TOTAL_COLS).getValues();
  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    if (normalizeCode_(row[COL.MA_KHACH]) === code) {
      var guestsNum = parseInt(row[COL.SO_NGUOI], 10);
      return jsonResponse_({
        ok: true,
        guest: {
          code: String(row[COL.MA_KHACH]).trim(),
          name: String(row[COL.XUNG_HO_TEN] || '').trim(),
          side: normalizeSide_(row[COL.NHA]),
          eventType: normalizeEventType_(row[COL.LOAI_THIEP], true),
          status: normalizeStatusToApi_(row[COL.TRANG_THAI_RSVP]),
          guests: isNaN(guestsNum) ? 0 : guestsNum,
          wish: String(row[COL.LOI_CHUC] || '').trim(),
        },
      });
    }
  }

  return jsonResponse_({ ok: false, error: 'Invalid guest code' });
}

function handleGetWishes_(rawEventType) {
  var sheet = getGuestSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return jsonResponse_({ ok: true, wishes: [] });
  }

  var filterEventType = normalizeEventType_(rawEventType, false);
  var data = sheet.getRange(2, 1, lastRow - 1, TOTAL_COLS).getValues();
  var items = [];

  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    var wishText = String(row[COL.LOI_CHUC] || '').trim();
    var showFlag = row[COL.HIEN_THI_LOI_CHUC];
    var isVisible = showFlag === true || String(showFlag).trim().toUpperCase() === 'TRUE';

    if (!wishText || !isVisible) {
      continue;
    }

    if (filterEventType) {
      var rowEventType = normalizeEventType_(row[COL.LOAI_THIEP], true);
      if (rowEventType !== filterEventType) {
        continue;
      }
    }

    var rawUpdated = row[COL.THOI_GIAN_CAP_NHAT];
    items.push({
      name: String(row[COL.XUNG_HO_TEN] || '').trim() || 'Khách mời',
      wish: wishText,
      updatedAt: formatDisplayTimestamp_(rawUpdated),
      _sortTs: parseTimestampToMs_(rawUpdated),
      _rowOrder: i,
    });
  }

  // Sắp xếp mới nhất lên trên (nếu cùng/thiếu thời gian thì giữ dòng dưới cùng lên trước)
  items.sort(function (a, b) {
    if (b._sortTs !== a._sortTs) {
      return b._sortTs - a._sortTs;
    }
    return b._rowOrder - a._rowOrder;
  });

  // Tuyệt đối KHÔNG trả về MaKhach hay thông tin riêng tư của khách khác
  var publicWishes = items.map(function (item) {
    return {
      name: item.name,
      wish: item.wish,
      updatedAt: item.updatedAt,
    };
  });

  return jsonResponse_({ ok: true, wishes: publicWishes });
}

/* ============================================================================
 * HELPERS (BẢO MẬT, SANITIZE, CHUẨN HÓA DỮ LIỆU)
 * ============================================================================ */

function getGuestSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error('Không tìm thấy tab "' + SHEET_NAME + '" trong Google Sheet.');
  }
  return sheet;
}

function isAuthorized_(providedSecret) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  if (!expected || !providedSecret) {
    return false;
  }
  return safeStringEqual_(String(providedSecret), String(expected));
}

function safeStringEqual_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function normalizeCode_(value) {
  return String(value == null ? '' : value).trim().toUpperCase();
}

/**
 * Xác định loại thiệp mặc định theo ngày giờ hiện tại (GMT+7):
 * - Trước ngày 16/01/2027: 'DinhHon'
 * - Từ / sau ngày 16/01/2027: 'ThanhHon'
 */
function getDefaultEventType_() {
  var cutoff = new Date(EVENT_TYPE_SWITCH_ISO);
  return new Date().getTime() < cutoff.getTime() ? 'DinhHon' : 'ThanhHon';
}

function normalizeEventType_(value, fallbackToDefault) {
  var raw = String(value == null ? '' : value)
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');

  if (
    raw === 'dinhhon' ||
    raw === 'đínhhôn' ||
    raw === 'ledinhhon' ||
    raw === 'lễđínhhôn' ||
    raw === 'engagement'
  ) {
    return 'DinhHon';
  }
  if (
    raw === 'thanhhon' ||
    raw === 'thànhhôn' ||
    raw === 'damcuoi' ||
    raw === 'đámcưới' ||
    raw === 'wedding'
  ) {
    return 'ThanhHon';
  }
  return fallbackToDefault ? getDefaultEventType_() : '';
}

function normalizeSide_(value) {
  var raw = String(value == null ? '' : value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');

  if (raw === 'nhatrai' || raw === 'nhàtrai' || raw === 'groom') {
    return 'NhaTrai';
  }
  if (raw === 'nhagai' || raw === 'nhàgái' || raw === 'bride') {
    return 'NhaGai';
  }
  return '';
}

function normalizeStatusToApi_(value) {
  var raw = String(value == null ? '' : value).trim().toLowerCase();
  if (!raw) return '';
  if (
    raw === 'attending' ||
    raw.indexOf('sẽ tham dự') !== -1 ||
    raw.indexOf('có tham dự') !== -1 ||
    raw === 'tham dự'
  ) {
    return 'attending';
  }
  if (
    raw === 'declined' ||
    raw.indexOf('không') !== -1 ||
    raw.indexOf('tiếc') !== -1
  ) {
    return 'declined';
  }
  return '';
}

/**
 * Chống Formula Injection (CSV/Sheets Injection):
 * Nếu chuỗi bắt đầu bằng =, +, -, @ -> thêm dấu nháy đơn ' ở đầu trước khi lưu.
 */
function sanitizeForSheet_(text) {
  if (!text) return '';
  var firstChar = text.charAt(0);
  if (firstChar === '=' || firstChar === '+' || firstChar === '-' || firstChar === '@') {
    return "'" + text;
  }
  return text;
}

function formatDisplayTimestamp_(raw) {
  if (!raw) return '';
  if (Object.prototype.toString.call(raw) === '[object Date]' && !isNaN(raw.getTime())) {
    return Utilities.formatDate(raw, TIMEZONE, DATE_FORMAT);
  }
  return String(raw).trim();
}

function parseTimestampToMs_(raw) {
  if (!raw) return 0;
  if (Object.prototype.toString.call(raw) === '[object Date]' && !isNaN(raw.getTime())) {
    return raw.getTime();
  }
  var str = String(raw).trim();
  // Khớp định dạng dd/MM/yyyy HH:mm:ss
  var match = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (match) {
    var day = parseInt(match[1], 10);
    var month = parseInt(match[2], 10) - 1;
    var year = parseInt(match[3], 10);
    var hour = parseInt(match[4] || '0', 10);
    var minute = parseInt(match[5] || '0', 10);
    var second = parseInt(match[6] || '0', 10);
    return new Date(year, month, day, hour, minute, second).getTime();
  }
  var parsed = Date.parse(str);
  return isNaN(parsed) ? 0 : parsed;
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
