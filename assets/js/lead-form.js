/* ToucHigh lead form for Chinese pages (zh-Hans, zh-Hant).
 *
 * Chinese factories rarely use Google Meet or Zoom, and Calendly is English-only, so on Chinese
 * pages the "book a call" buttons open a 企业微信收集表 (WeCom form) instead.
 * The form opens only inside WeChat / WeCom (a desktop browser asks for a WeChat login, a phone
 * browser asks to open it in WeChat), so:
 *   desktop  - the QR code is the main way in; a small link opens the form in the browser.
 *   phone    - "在微信里填写" copies the link and opens WeChat (WeChat cannot be told to open a given
 *              page from outside, so the visitor pastes it into a chat and taps it); "用企业微信打开"
 *              opens the form straight in WeCom (the same wxwork:// link the form's own page uses);
 *              the QR code, to save and scan from the album, stays as a fallback.
 *   WeChat   - the button goes straight to the form.
 * Every other language keeps Calendly.
 *
 * WEB_FORM_URL is a questionnaire that opens in any browser without a login (腾讯问卷). Once it is set, the
 * booking buttons go straight to it on every device, and nothing of the above is used any more.
 *
 * With PUSH or SUBMIT_URL the buttons open a form on the page itself, filled in and sent right there (phones, desktops,
 * inside WeChat). Two ways to send it:
 *   SUBMIT_URL  our own receiver, which stores the booking and tells the 企业微信 group. Every Chinese page asks it once,
 *               after loading, whether it is there (GET, {"ok":true}), and uses it if so.
 *   PUSH        until the receiver runs: the page posts straight to the group. 企业微信 lets a page send, but not read the
 *               answer, so "sent" means that 企业微信 answered; a refusal (more than 20 messages a minute, address no
 *               longer valid) goes unseen. Anyone who reads this file can post to the group with it, writing it backwards
 *               only keeps it from simple scanners. Once the receiver runs: empty PUSH, and replace the push in the group.
 * Only with our own form can the site know that a booking was SENT, and it says so
 * with generate_lead {location, form: 'booking'}, the event name a booked Calendly meeting uses. Nothing the visitor
 * typed goes into an event. If sending fails, what was typed stays and the questionnaire is offered instead.
 * From any host but touchigh.com and touchigh.ai the group's message starts with 【测试】.
 * What the receiver has to do: tools/BOOKING-API-zh.md
 *
 *   SUBMIT_URL   our own receiver ('' = not in use)
 *   PUSH         key of the group's push address ('' = not in use; without both, the buttons go to the questionnaire).
 *                To look at the form without sending: localhost or the preview site with ?booking=demo.
 *   WEB_FORM_URL the questionnaire link ('' = not in use, the buttons then work as described above)
 *   FORM_URL     the 收集表 link ('' turns all of this off; the buttons then open Calendly)
 *   FORM_QR_IMG  the form's QR code (exported from 企业微信)
 *   BIZ_QR_IMG   optional: the business team's「联系我」QR code, shown next to the form QR
 */
(function () {
  var SUBMIT_URL = 'https://touchigh.com/api/booking';
  var PUSH = 'YWIyZTE1NmUzODEwLTc4ZGEtZTBhNC0xMTk3LTNhNzU2OTY3';
  var WEB_FORM_URL = 'https://wj.qq.com/s2/29178998/5yal/';
  var FORM_URL = 'https://doc.weixin.qq.com/forms/ANoAMgeFAG8AaUAYQZjANsCNQ8bLRuaPf';
  var FORM_QR_IMG = 'media/lead-form-qr.png';
  var BIZ_QR_IMG = '';
  if (!FORM_URL && !WEB_FORM_URL && !SUBMIT_URL && !PUSH) return;

  var HOST = location.hostname;
  var DEMO = /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(HOST) && /[?&]booking=demo\b/.test(location.search);

  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/assets\/js\/lead-form\.js.*$/, '') : '/';

  var TEXT = {
    'zh-Hans': {
      title: '预约 30 分钟沟通',
      lead: '留下称呼、电话和方便的时间，我们会在 1 个工作日内通过电话或微信联系您，确认沟通时间。沟通方式可选电话、微信或腾讯会议。',
      steps: ['用微信扫码填写，约 1 分钟', '1 个工作日内，商务同事联系您确认时间', '30 分钟沟通，讲清服务内容和价格'],
      stepsMob: ['在微信或企业微信里填写，约 1 分钟', '1 个工作日内，商务同事联系您确认时间', '30 分钟沟通，讲清服务内容和价格'],
      wx: '在微信里填写',
      wxGo: '已复制链接，正在打开微信…',
      wxTip: '链接已复制。在微信里把它粘贴发给「文件传输助手」，点开就能填写。',
      wxTipNoCopy: '请长按下面的链接复制，在微信里粘贴发给「文件传输助手」，点开就能填写：',
      wk: '用企业微信打开',
      wkTip: '没有打开？可能没有安装企业微信，请用上面的「在微信里填写」。',
      qrMore: '也可以用二维码',
      scanForm: '微信扫一扫，填写预约表单',
      scanBiz: '微信扫一扫，直接加商务同事',
      saveQr: '长按保存二维码，在微信「扫一扫」里选相册识别',
      pressBiz: '在微信里长按二维码，直接加商务同事',
      openDesk: '也可以在电脑浏览器打开（需用微信扫码登录）',
      privacy: '提交的信息只用于联系您、安排沟通，详见',
      privacyUrl: 'zh/privacy/',
      privacyLink: '隐私政策',
      close: '关闭',
      form: {
        lead: '填好后，我们会在 1 个工作日内通过电话或微信联系您，确认沟通时间。',
        steps: ['在这里填写，约 1 分钟', '1 个工作日内，商务同事联系您确认时间', '30 分钟沟通，讲清服务内容和价格'],
        demo: '预览版：现在还不能真正提交，填的内容不会发出。',
        name: '称呼', namePh: '怎么称呼您',
        phone: '手机号', phonePh: '方便联系到您的号码',
        company: '公司名称', companyPh: '公司或工厂名',
        product: '主营产品', productPh: '例如：手机电池、卫浴扶手',
        way: '沟通方式', ways: ['电话', '微信', '腾讯会议'],
        date: '方便的日期', slot: '时段', slots: ['上午', '下午', '晚上'],
        more: '再多说几句（选填）',
        wechat: '微信号', site: '官网或店铺链接',
        market: '想做的海外市场（可多选）', markets: ['北美', '欧洲', '中东', '东南亚', '拉美', '非洲', '其他'],
        stage: '海外社媒做到哪一步', stages: ['还没开始', '有账号但很少发', '有人在做但没询盘', '已有询盘想做大'],
        agree: '我同意 ToucHigh 用以上信息联系我、安排沟通，详见',
        send: '提交预约', sending: '正在提交…',
        eName: '请填写称呼', ePhone: '请填写能联系到您的手机号', eCompany: '请填写公司名称', eProduct: '请填写主营产品', eAgree: '请先勾选同意',
        fail: '没有收到确认，填的内容还在。请再点一次提交，或换用腾讯问卷填写。',
        alt: '换用腾讯问卷填写',
        done: '已收到您的预约', doneText: '1 个工作日内，商务同事会联系您确认时间。',
        demoDone: '预览版：内容没有发出', demoDoneText: '接收接通以后，客户提交完会在这里看到「已收到您的预约。1 个工作日内，商务同事会联系您确认时间。」',
        ok: '好的'
      }
    },
    'zh-Hant': {
      title: '預約 30 分鐘溝通',
      lead: '留下稱呼、電話和方便的時間，我們會在 1 個工作日內透過電話或微信聯繫您，確認溝通時間。溝通方式可選電話、微信或騰訊會議。',
      steps: ['用微信掃碼填寫，約 1 分鐘', '1 個工作日內，商務同事聯繫您確認時間', '30 分鐘溝通，講清服務內容和價格'],
      stepsMob: ['在微信或企業微信裡填寫，約 1 分鐘', '1 個工作日內，商務同事聯繫您確認時間', '30 分鐘溝通，講清服務內容和價格'],
      wx: '在微信裡填寫',
      wxGo: '已複製連結，正在開啟微信…',
      wxTip: '連結已複製。在微信裡把它貼上傳給「檔案傳輸助手」，點開就能填寫。',
      wxTipNoCopy: '請長按下面的連結複製，在微信裡貼上傳給「檔案傳輸助手」，點開就能填寫：',
      wk: '用企業微信開啟',
      wkTip: '沒有開啟？可能沒有安裝企業微信，請用上面的「在微信裡填寫」。',
      qrMore: '也可以用二維碼',
      scanForm: '微信掃一掃，填寫預約表單',
      scanBiz: '微信掃一掃，直接加商務同事',
      saveQr: '長按儲存二維碼，在微信「掃一掃」裡選相簿識別',
      pressBiz: '在微信裡長按二維碼，直接加商務同事',
      openDesk: '也可以在電腦瀏覽器開啟（需用微信掃碼登入）',
      privacy: '提交的資訊只用於聯繫您、安排溝通，詳見',
      privacyUrl: 'zh-hant/privacy/',
      privacyLink: '隱私政策',
      close: '關閉',
      form: {
        lead: '填好後，我們會在 1 個工作日內透過電話或微信聯繫您，確認溝通時間。',
        steps: ['在這裡填寫，約 1 分鐘', '1 個工作日內，商務同事聯繫您確認時間', '30 分鐘溝通，講清服務內容和價格'],
        demo: '預覽版：現在還不能真正提交，填的內容不會發出。',
        name: '稱呼', namePh: '怎麼稱呼您',
        phone: '手機號碼', phonePh: '方便聯繫到您的號碼',
        company: '公司名稱', companyPh: '公司或工廠名',
        product: '主營產品', productPh: '例如：手機電池、衛浴扶手',
        way: '溝通方式', ways: ['電話', '微信', '騰訊會議'],
        date: '方便的日期', slot: '時段', slots: ['上午', '下午', '晚上'],
        more: '再多說幾句（選填）',
        wechat: '微信號', site: '官網或店鋪連結',
        market: '想做的海外市場（可多選）', markets: ['北美', '歐洲', '中東', '東南亞', '拉美', '非洲', '其他'],
        stage: '海外社群做到哪一步', stages: ['還沒開始', '有帳號但很少發', '有人在做但沒詢盤', '已有詢盤想做大'],
        agree: '我同意 ToucHigh 用以上資訊聯繫我、安排溝通，詳見',
        send: '提交預約', sending: '正在提交…',
        eName: '請填寫稱呼', ePhone: '請填寫能聯繫到您的手機號碼', eCompany: '請填寫公司名稱', eProduct: '請填寫主營產品', eAgree: '請先勾選同意',
        fail: '沒有收到確認，填的內容還在。請再點一次提交，或換用騰訊問卷填寫。',
        alt: '換用騰訊問卷填寫',
        done: '已收到您的預約', doneText: '1 個工作日內，商務同事會聯繫您確認時間。',
        demoDone: '預覽版：內容沒有發出', demoDoneText: '接收接通以後，客戶提交完會在這裡看到「已收到您的預約。1 個工作日內，商務同事會聯繫您確認時間。」',
        ok: '好的'
      }
    }
  };

  function lang() {
    var l = (document.documentElement.lang || '').toLowerCase();
    if (l.indexOf('zh-hant') === 0 || l === 'zh-tw' || l === 'zh-hk') return 'zh-Hant';
    if (l.indexOf('zh') === 0) return 'zh-Hans';
    return null;
  }

  var CSS = '' +
    '.thlf-back{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9999;background:rgba(29,29,29,.55);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif}' +
    '.thlf-back *{box-sizing:border-box}.thlf-back :focus:not(:focus-visible){outline:none}' +
    '.thlf{position:relative;width:100%;max-width:680px;max-height:calc(100vh - 40px);overflow:auto;background:#FFFFFF;border-radius:24px;box-shadow:0 24px 64px rgba(29,29,29,.25);color:#1D1D1D}' +
    '.thlf-in{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:28px;align-items:start;padding:36px 36px 26px}' +
    '.thlf-in.two{grid-template-columns:1fr}' +
    '.thlf h2{margin:0;padding-right:40px;font-size:26px;line-height:1.25;font-weight:800;letter-spacing:-.01em}' +
    '.thlf p{margin:12px 0 0;font-size:15px;line-height:1.65;color:#4D4541}' +
    '.thlf ol{list-style:none;margin:18px 0 0;padding:0;display:grid;gap:10px}' +
    '.thlf li{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5;color:#1D1D1D}' +
    '.thlf li b{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;background:#FFE9DB;color:#C2571B;font-size:12px;font-weight:800}' +
    '.thlf-qrs{display:grid;gap:14px}' +
    '.thlf-in.two .thlf-qrs{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}' +
    '.thlf-qr{text-align:center;padding:16px;border:1px solid #F0E6E0;border-radius:18px;background:#FFF8F3}' +
    '.thlf-qr img{display:block;width:180px;max-width:100%;height:auto;margin:0 auto;border-radius:8px;background:#FFFFFF}' +
    '.thlf-qr span{display:block;margin-top:10px;font-size:13px;font-weight:700;line-height:1.5;color:#1D1D1D}' +
    '.thlf-qr span.thlf-mob{display:none}' +
    '.thlf-link{display:inline-block;margin-top:16px;font-size:13px;color:#4D4541;text-decoration:underline}' +
    '.thlf-act{display:grid;gap:12px}' +
    '.thlf-b{display:flex;width:100%;align-items:center;justify-content:center;height:50px;padding:0 20px;border-radius:999px;font-size:16px;font-weight:700;text-decoration:none;font-family:inherit;cursor:pointer}' +
    '.thlf-b1{background:#FF934D;color:#1D1D1D}.thlf-b2{background:#FFFFFF;color:#1D1D1D;border:1.5px solid #1D1D1D}' +
    '.thlf .thlf-tip{margin:-2px 0 0;padding:10px 12px;border-radius:12px;background:#FFF8F3;font-size:13px;line-height:1.6;color:#1D1D1D}' +
    '.thlf-tip[hidden]{display:none}' +
    '.thlf-url{display:block;margin-top:6px;font-size:13px;word-break:break-all;-webkit-user-select:all;user-select:all;color:#C2571B}' +
    '.thlf-more{margin-top:4px;font-size:13px;color:#4D4541}.thlf-more summary{cursor:pointer;text-decoration:underline;list-style:none}.thlf-more summary::-webkit-details-marker{display:none}' +
    '.thlf-more .thlf-qr{margin-top:12px}.thlf-more .thlf-qr img{width:150px}' +
    '.thlf-note{margin:0;padding:14px 36px 18px;border-top:1px solid #F0E6E0;font-size:12px;line-height:1.6;color:#8A7F7A}' +
    '.thlf-note a{color:#4D4541;text-decoration:underline}' +
    '.thlf-x{position:absolute;top:14px;right:14px;width:36px;height:36px;border-radius:999px;border:0;background:#F5EFEB;color:#1D1D1D;font-size:20px;line-height:36px;cursor:pointer}' +
    '.thlf-in.m{grid-template-columns:1fr;gap:20px}' +
    '@media (max-width:640px){.thlf-in{grid-template-columns:1fr;gap:18px;padding:28px 22px 20px}.thlf h2{font-size:22px}' +
    '.thlf-qr span.thlf-desk{display:none}.thlf-qr span.thlf-mob{display:block}' +
    '.thlf-note{padding:12px 22px 16px}}';

  // the form itself: a card on desktops, a sheet that fills the screen on phones
  var FORM_CSS = '' +
    '.thbf{position:relative;display:grid;grid-template-columns:300px minmax(0,1fr);width:100%;max-width:880px;max-height:calc(100vh - 40px);overflow:hidden;background:#FFFFFF;border-radius:24px;box-shadow:0 24px 64px rgba(29,29,29,.25);color:#1D1D1D;text-align:left}' +
    '.thbf-side{padding:36px 28px;background:#FEF1EC;overflow:auto}' +
    '.thbf h2{margin:0;font-size:26px;line-height:1.25;font-weight:800;letter-spacing:-.01em}' +
    '.thbf-side p{margin:12px 0 0;font-size:15px;line-height:1.65;color:#413A36}' +
    '.thbf ol{list-style:none;margin:22px 0 0;padding:0;display:grid;gap:12px}' +
    '.thbf li{display:flex;gap:10px;font-size:14px;line-height:1.55}' +
    '.thbf li b{flex:none;width:22px;height:22px;border-radius:999px;background:#FFDBC9;color:#9A4600;font-size:12px;line-height:22px;text-align:center}' +
    '.thbf form{display:flex;flex-direction:column;min-height:0;max-height:calc(100vh - 40px);margin:0}' +
    '.thbf-body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:36px 32px 20px}' +
    '.thbf-demo{margin:0 40px 20px 0;padding:10px 14px;border-radius:12px;background:#1D1D1D;color:#FFFFFF;font-size:14px;line-height:1.55;font-weight:600}' +
    '.thbf-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px 16px}' +
    '.thbf-g>div{min-width:0}.thbf-w{grid-column:1/-1}' +
    '.thbf label.l,.thbf .l{display:block;margin:0 0 8px;font-size:14px;line-height:1.4;font-weight:700}' +
    '.thbf .l i{margin-left:3px;font-style:normal;color:#9A4600}' +
    '.thbf input[type=text],.thbf input[type=tel],.thbf input[type=date]{display:block;width:100%;min-width:0;height:48px;margin:0;padding:0 14px;border:1.5px solid #D0C4BF;border-radius:12px;background:#FFFFFF;color:#1D1D1D;font-family:inherit;font-size:16px;line-height:1.2;-webkit-appearance:none;appearance:none}' +
    '.thbf input::placeholder{color:#726965;opacity:1}' +
    '.thbf input:focus-visible,.thbf .c input:focus-visible+span,.thbf button:focus-visible,.thbf summary:focus-visible,.thbf a:focus-visible{outline:3px solid #FFB68C;outline-offset:1px}' +
    '.thbf input[aria-invalid=true]{border-color:#9A4600;background:#FFF1EA}' +
    '.thbf .e{display:block;margin-top:6px;font-size:13px;line-height:1.4;font-weight:600;color:#9A4600}.thbf .e:empty{display:none}' +
    '.thbf fieldset{min-width:0;margin:0;padding:0;border:0}.thbf legend{padding:0}' +
    '.thbf .cs{display:flex;flex-wrap:wrap;gap:8px}' +
    '.thbf .c{position:relative;display:block;margin:0;cursor:pointer}' +
    '.thbf .c input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}' +
    '.thbf .c span{display:block;padding:0 16px;border:1.5px solid #D0C4BF;border-radius:12px;font-size:15px;line-height:45px;white-space:nowrap}' +
    '.thbf .c input:checked+span{border-color:#FF934D;background:#FFEDE5;font-weight:700}' +
    '.thbf details{margin-top:20px;border-top:1px solid #F0E6E0}' +
    '.thbf summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;font-size:15px;font-weight:700;cursor:pointer;list-style:none}.thbf summary::-webkit-details-marker{display:none}' +
    '.thbf summary:after{content:"";width:9px;height:9px;margin-right:5px;border:solid #1D1D1D;border-width:0 2px 2px 0;transform:rotate(45deg) translate(-2px,-2px)}.thbf details[open] summary:after{transform:rotate(225deg) translate(-2px,-2px)}' +
    '.thbf details .thbf-g{padding:8px 0 4px}' +
    '.thbf-foot{flex:none;padding:16px 32px 22px;border-top:1px solid #F0E6E0;background:#FFFFFF}' +
    '.thbf-ok{position:relative;display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.6;color:#413A36;cursor:pointer}' +
    '.thbf-ok input{flex:none;width:20px;height:20px;margin:1px 0 0;accent-color:#FF934D}' +
    '.thbf-ok a{color:#1D1D1D;text-decoration:underline}' +
    '.thbf-hp{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}' +
    '.thbf-send{display:block;width:100%;height:52px;margin:14px 0 0;border:0;border-radius:999px;background:#FF934D;color:#1D1D1D;font-family:inherit;font-size:16px;font-weight:700;line-height:52px;text-align:center;cursor:pointer}' +
    '.thbf-send[disabled]{opacity:.6;cursor:default}' +
    '.thbf-alt{display:block;margin:12px auto 0;padding:4px 8px;border:0;background:none;color:#413A36;font-family:inherit;font-size:13px;line-height:1.5;text-decoration:underline;cursor:pointer}' +
    '.thbf-fail{margin:12px 0 0;padding:10px 14px;border-radius:12px;background:#FFF1EA;font-size:14px;line-height:1.55;font-weight:600;color:#9A4600}.thbf-fail[hidden],.thbf-alt[hidden]{display:none}' +
    '.thbf-end{align-self:center;padding:56px 40px;text-align:center}.thbf-end p{margin:14px auto 0;max-width:360px;font-size:16px;line-height:1.7;color:#413A36}.thbf-end .thbf-send{max-width:240px;margin:28px auto 0}' +
    '.thbf-tick{width:64px;height:64px;margin:0 auto 20px;border-radius:999px;background:#FF934D;position:relative}.thbf-tick:after{content:"";position:absolute;left:24px;top:16px;width:14px;height:26px;border:solid #1D1D1D;border-width:0 4px 4px 0;transform:rotate(45deg)}' +
    '.thbf .thlf-x{z-index:2;width:44px;height:44px;line-height:44px;font-size:22px}' +
    '@media (max-width:767px){.thlf-back.f{align-items:flex-end;padding:0}' +
    '.thbf{display:flex;flex-direction:column;max-width:none;height:calc(100vh - 28px);height:calc(100dvh - 28px);max-height:none;border-radius:24px 24px 0 0;overflow:hidden}' +
    '.thbf-side{flex:none;padding:20px 72px 16px 20px;overflow:visible}.thbf h2{font-size:22px}.thbf-side p{margin-top:6px;font-size:14px;line-height:1.55}.thbf-side ol{display:none}' +
    '.thbf form{flex:1;max-height:none}.thbf-body{padding:20px 20px 24px}.thbf-demo{margin:0 0 18px}' +
    '.thbf-g{grid-template-columns:minmax(0,1fr);gap:16px}' +
    '.thbf .cs.eq{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.thbf .cs.eq span{padding:0 4px;text-align:center}' +
    '.thbf-foot{padding:12px 20px calc(12px + env(safe-area-inset-bottom))}.thbf-send{margin-top:10px}.thbf-alt{margin-top:6px}' +
    '.thbf-end{margin:auto;padding:32px 24px}}' +
    '@media (max-width:767px) and (max-height:520px){.thbf-side p{display:none}.thbf-side{padding:10px 72px 10px 20px}.thbf-foot{padding-top:8px}}';

  // phones and tablets: the WeChat / WeCom apps are on the same device
  var PHONE = /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var WECOM = 'wxwork://wedocs/opendocwithurl?url=' + encodeURIComponent(FORM_URL);

  // synchronous copy, so it still counts as part of the tap before WeChat opens
  function copyNow(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) {}
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    if (!ok && navigator.clipboard) {
      try { navigator.clipboard.writeText(text).then(function () {}, function () {}); } catch (e) {}
    }
    return ok;
  }

  var open = null;

  function close() {
    if (!open || open.busy) return;   // while a booking is being sent the visitor has to see how it ends
    open.back.remove();
    document.removeEventListener('keydown', open.key);
    document.documentElement.style.overflow = open.ov;
    if (open.from && open.from.focus) open.from.focus();
    open = null;
  }

  function show(from, where) {
    var t = TEXT[lang()];
    if (!document.getElementById('thlf-css')) {
      var st = document.createElement('style'); st.id = 'thlf-css'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var qrs = '<div class="thlf-qr"><img src="' + base + FORM_QR_IMG + '" alt="" width="180" height="180">' +
      '<span class="thlf-desk">' + t.scanForm + '</span><span class="thlf-mob">' + t.saveQr + '</span></div>';
    if (BIZ_QR_IMG) {
      qrs += '<div class="thlf-qr"><img src="' + base + BIZ_QR_IMG + '" alt="" width="180" height="180">' +
        '<span class="thlf-desk">' + t.scanBiz + '</span><span class="thlf-mob">' + t.pressBiz + '</span></div>';
    }
    var steps = function (list) {
      return '<ol>' + list.map(function (x, i) { return '<li><b>' + (i + 1) + '</b><span>' + x + '</span></li>'; }).join('') + '</ol>';
    };
    var side = PHONE ?
      '<div class="thlf-act">' +
        '<a class="thlf-b thlf-b1" href="weixin://" data-wx>' + t.wx + '</a>' +
        '<p class="thlf-tip" data-wxtip hidden></p>' +
        '<a class="thlf-b thlf-b2" href="' + WECOM + '" data-wk>' + t.wk + '</a>' +
        '<p class="thlf-tip" data-wktip hidden>' + t.wkTip + '</p>' +
        '<details class="thlf-more"><summary>' + t.qrMore + '</summary><div class="thlf-qrs">' + qrs + '</div></details>' +
      '</div>' :
      '<div class="thlf-qrs">' + qrs + '</div>';
    var back = document.createElement('div');
    back.className = 'thlf-back';
    back.innerHTML =
      '<div class="thlf" role="dialog" aria-modal="true" aria-labelledby="thlf-t">' +
        '<button type="button" class="thlf-x" aria-label="' + t.close + '">×</button>' +
        '<div class="thlf-in' + (PHONE ? ' m' : (BIZ_QR_IMG ? ' two' : '')) + '"><div>' +
          '<h2 id="thlf-t">' + t.title + '</h2>' +
          '<p>' + t.lead + '</p>' +
          steps(PHONE ? t.stepsMob : t.steps) +
          (PHONE ? '' : '<a class="thlf-link" href="' + FORM_URL + '" target="_blank" rel="noopener">' + t.openDesk + '</a>') +
        '</div>' +
        '<div>' + side + '</div>' +
        '</div>' +
        '<p class="thlf-note">' + t.privacy + ' <a href="' + base + t.privacyUrl + '" target="_blank" rel="noopener">' + t.privacyLink + '</a>。</p>' +
      '</div>';
    document.body.appendChild(back);
    var key = function (e) { if (e.key === 'Escape') close(); };
    open = { back: back, key: key, from: from, ov: document.documentElement.style.overflow };
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', key);
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    back.querySelector('.thlf-x').addEventListener('click', close);
    var ev = function (name) { try { gtag('event', name, { location: where }); } catch (e) {} };
    if (PHONE) {
      var wx = back.querySelector('[data-wx]'), wxTip = back.querySelector('[data-wxtip]');
      wx.addEventListener('click', function (e) {
        var ok = copyNow(FORM_URL);
        ev('lead_form_wechat');
        if (ok) {
          wxTip.textContent = t.wxTip;
          wx.textContent = t.wxGo;
          setTimeout(function () { wx.textContent = t.wx; }, 4000);  // ready to tap again on the way back
        } else {
          e.preventDefault();  // nothing to paste yet: let them copy it by hand first
          wxTip.innerHTML = t.wxTipNoCopy + '<span class="thlf-url">' + FORM_URL + '</span>';
        }
        wxTip.hidden = false;
      });
      var wk = back.querySelector('[data-wk]'), wkTip = back.querySelector('[data-wktip]');
      wk.addEventListener('click', function () {
        ev('lead_form_wecom');
        var left = false, seen = function () { if (document.hidden) left = true; };
        document.addEventListener('visibilitychange', seen);
        setTimeout(function () {
          document.removeEventListener('visibilitychange', seen);
          if (!left && !document.hidden) wkTip.hidden = false;
        }, 2500);
      });
    } else {
      back.querySelector('.thlf-link').addEventListener('click', function () { ev('lead_form_go'); });
    }
    back.querySelector('.thlf-x').focus();
    try { gtag('event', 'lead_form_open', { location: where }); } catch (e) {}
  }

  /* ---------- our own form ---------- */

  // every popup opens and closes the same way
  function mount(back, from, first) {
    document.body.appendChild(back);
    var key = function (e) {
      if (e.key === 'Escape') { if (!e.isComposing && e.keyCode !== 229) close(); return; }   // not the Escape that drops unfinished pinyin
      if (e.key !== 'Tab') return;
      var f = [].filter.call(back.querySelectorAll('a[href],button,input,summary'), function (x) { return x.offsetParent && !x.disabled && x.tabIndex >= 0; });
      if (!f.length) return;
      var last = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === f[0] || !back.contains(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !back.contains(at))) { e.preventDefault(); f[0].focus(); }
    };
    open = { back: back, key: key, from: from, ov: document.documentElement.style.overflow };
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', key);
    // a click beside the card closes it, but not the second half of a double click on the button,
    // nor a text selection that started in a field and ended outside
    var born = Date.now(), down = null;
    back.addEventListener('mousedown', function (e) { down = e.target; });
    back.addEventListener('click', function (e) { if (e.target === back && down === back && Date.now() - born > 500) close(); });
    back.querySelector('.thlf-x').addEventListener('click', close);
    (first || back.querySelector('.thlf-x')).focus();
  }

  function track(name, where) { try { gtag('event', name, { location: where }); } catch (e) {} }

  var draft = null;   // what was typed, kept while the page is open so closing the popup loses nothing

  // the id belongs to what is sent: the same content again keeps it, so the server stores it once;
  // corrected content gets a new one, so a corrected phone number is not dropped as a repeat
  var tried = '', tryId = '';

  function newId() {
    try { return crypto.randomUUID(); } catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
  }

  // on touchigh.com itself the same server is asked without crossing domains
  var RECEIVER = /(^|\.)touchigh\.com$/.test(HOST) ? SUBMIT_URL.replace(/^https:\/\/touchigh\.com/, '') : SUBMIT_URL;

  var ready = DEMO, asked = DEMO;   // ready: the receiver has answered, so bookings go there
  function ask() {
    if (asked || !RECEIVER || !window.fetch || !lang()) return;
    asked = true;
    fetch(RECEIVER, { credentials: 'omit', cache: 'no-store' }).then(function (r) {
      return r.json().then(function (j) { ready = r.ok && !!j && j.ok === true; });
    }).then(null, function () {});
  }
  if (document.readyState === 'complete') ask(); else window.addEventListener('load', ask);
  // the home page changes its language in place
  if (window.MutationObserver) new MutationObserver(ask).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  // the same message the receiver writes (tools/booking-receiver/server.mjs), sent by the page itself
  function message(d) {
    var at = new Date(Date.now() + 8 * 3600e3).toISOString();   // Beijing time
    var s = [/(^|\.)touchigh\.(com|ai)$/.test(HOST) ? '' : '【测试】', '官网新预约，请在 1 个工作日内联系'].join('');
    [['称呼', d.name], ['手机号', d.phone], ['公司', d.company], ['主营产品', d.product], ['沟通方式', d.way],
      ['方便时间', [d.date, d.slot].filter(Boolean).join(' ')], ['微信号', d.wechat], ['官网或店铺', d.site], ['目标市场', (d.market || []).join('、')],
      ['海外社媒', d.stage], ['提交时间', at.slice(5, 10).replace('-', '/') + ' ' + at.slice(11, 16)], ['来自页面', d.page]].forEach(function (x) {
      var v = String(x[1] || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
      if (v) s += '\n' + x[0] + '：' + v;
    });
    while (encodeURIComponent(s).replace(/%../g, 'x').length > 2000) s = s.slice(0, -10);   // 2048 bytes at most
    return JSON.stringify({ msgtype: 'text', text: { content: s } });
  }

  function send(data) {
    var straight = !ready;
    if (straight && data.fax) return Promise.resolve();   // a bot: let it think it worked
    if (straight && !PUSH) return Promise.reject();
    var stop = window.AbortController ? new AbortController() : null;
    return new Promise(function (ok, no) {   // ends after 15 s in every browser, so the visitor is never left waiting
      var timer = setTimeout(function () { no(new Error('timeout')); if (stop) stop.abort(); }, 15000);
      fetch(straight ? 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=' + atob(PUSH).split('').reverse().join('') : RECEIVER, {
        method: 'POST', mode: straight ? 'no-cors' : 'cors', credentials: 'omit', signal: stop ? stop.signal : undefined,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },   // no preflight, like the statistics calls
        body: straight ? message(data) : JSON.stringify(data)
      }).then(function (r) { return straight || r.json().then(function (j) { if (!r.ok || !j || j.ok !== true) throw new Error('refused'); }); })
        .then(function () { clearTimeout(timer); ok(); }, function (e) { clearTimeout(timer); no(e); });
    });
  }

  // numbers copied from a contacts app carry invisible marks, Chinese keyboards type full-width digits
  function tidy(v) {
    v = v.trim();
    return v.normalize ? v.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff()]/g, '').trim() : v;
  }

  function showForm(from, where) {
    if (open) return;
    var l = lang(), t = TEXT[l], f = t.form;
    if (!document.getElementById('thbf-css')) {
      var st = document.createElement('style'); st.id = 'thbf-css'; st.textContent = CSS + FORM_CSS;
      document.head.appendChild(st);
    }
    var must = '<i aria-hidden="true">*</i>';
    var input = function (k, type, auto, max, need) {
      return '<div><label class="l" for="thbf-' + k + '">' + f[k] + (need ? must : '') + '</label>' +
        '<input id="thbf-' + k + '" name="' + k + '" type="' + type + '" maxlength="' + max + '" autocomplete="' + auto + '"' +
        (f[k + 'Ph'] ? ' placeholder="' + f[k + 'Ph'] + '"' : '') + (need ? ' aria-required="true" aria-describedby="thbf-e-' + k + '"' : '') + '>' +
        (need ? '<span class="e" id="thbf-e-' + k + '"></span>' : '') + '</div>';
    };
    // the value sent is always the simplified text, so the list reads the same for both kinds of Chinese
    var plain = TEXT['zh-Hans'].form;
    var picks = function (k, list, type, cls) {
      return '<fieldset class="' + (cls || '') + '"><legend class="l">' + f[k] + '</legend><div class="cs' + (f[list].length === 3 ? ' eq' : '') + '">' +
        f[list].map(function (x, i) { return '<label class="c"><input type="' + type + '" name="' + k + '" value="' + plain[list][i] + '"><span>' + x + '</span></label>'; }).join('') +
        '</div></fieldset>';
    };
    var back = document.createElement('div');
    back.className = 'thlf-back f';
    back.innerHTML =
      '<div class="thbf" role="dialog" aria-modal="true" aria-labelledby="thlf-t">' +
        '<button type="button" class="thlf-x" aria-label="' + t.close + '">×</button>' +
        '<div class="thbf-side"><h2 id="thlf-t">' + t.title + '</h2><p>' + f.lead + '</p>' +
          '<ol>' + f.steps.map(function (x, i) { return '<li><b>' + (i + 1) + '</b><span>' + x + '</span></li>'; }).join('') + '</ol></div>' +
        '<form novalidate>' +
          '<div class="thbf-body">' + (DEMO ? '<p class="thbf-demo">' + f.demo + '</p>' : '') +
            '<div class="thbf-g">' +
              input('name', 'text', 'name', 30, 1) + input('phone', 'tel', 'tel', 20, 1) +
              input('company', 'text', 'organization', 60, 1) + input('product', 'text', 'off', 80, 1) +
              picks('way', 'ways', 'radio', 'thbf-w') +
              input('date', 'date', 'off', 10) + picks('slot', 'slots', 'radio') +
            '</div>' +
            '<details><summary>' + f.more + '</summary><div class="thbf-g">' +
              input('wechat', 'text', 'off', 40) + input('site', 'text', 'url', 200) +
              picks('market', 'markets', 'checkbox', 'thbf-w') + picks('stage', 'stages', 'radio', 'thbf-w') +
            '</div></details>' +
            '<div class="thbf-hp" aria-hidden="true"><label><input name="hp_x1" type="text" tabindex="-1" autocomplete="off"></label></div>' +
          '</div>' +
          '<div class="thbf-foot">' +
            '<label class="thbf-ok"><input type="checkbox" name="agree" aria-describedby="thbf-e-agree"><span>' + f.agree + ' <a href="' + base + t.privacyUrl + '" target="_blank" rel="noopener">' + t.privacyLink + '</a>。</span></label>' +
            '<span class="e" id="thbf-e-agree"></span>' +
            '<p class="thbf-fail" role="alert" hidden>' + f.fail + '</p>' +
            '<button type="submit" class="thbf-send">' + f.send + '</button>' +
            (WEB_FORM_URL ? '<button type="button" class="thbf-alt" hidden>' + f.alt + '</button>' : '') +
          '</div>' +
        '</form>' +
      '</div>';
    var form = back.querySelector('form'), el = form.elements;
    var now = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; };
    el.date.min = now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate());

    var checked = function (k) { return [].filter.call(form.querySelectorAll('[name=' + k + ']'), function (x) { return x.checked; }).map(function (x) { return x.value; }); };
    var read = function () {
      var d = {};
      ['name', 'phone', 'company', 'product', 'date', 'wechat', 'site'].forEach(function (k) { d[k] = k === 'phone' ? tidy(el[k].value) : el[k].value.trim(); });
      d.way = checked('way')[0] || ''; d.slot = checked('slot')[0] || ''; d.stage = checked('stage')[0] || ''; d.market = checked('market');
      return d;
    };
    if (draft) {
      Object.keys(draft).forEach(function (k) {
        var v = draft[k];
        [].forEach.call(form.querySelectorAll('[name=' + k + ']'), function (x) {
          if (x.type === 'radio' || x.type === 'checkbox') x.checked = [].concat(v).indexOf(x.value) >= 0; else x.value = v;
        });
      });
      if (draft.wechat || draft.site || draft.stage || draft.market.length) form.querySelector('details').open = true;
    }

    var RULES = {
      name: function (v) { return v ? '' : f.eName; },
      phone: function (v) { return /^\+?\d[\d\s-]{6,19}$/.test(v) && v.replace(/\D/g, '').length >= 7 ? '' : f.ePhone; },
      company: function (v) { return v ? '' : f.eCompany; },
      product: function (v) { return v ? '' : f.eProduct; },
      agree: function () { return el.agree.checked ? '' : f.eAgree; }
    };
    var mark = function (k) {
      var msg = RULES[k](k === 'agree' ? '' : k === 'phone' ? tidy(el[k].value) : el[k].value.trim());
      document.getElementById('thbf-e-' + k).textContent = msg;
      if (msg) el[k].setAttribute('aria-invalid', 'true'); else el[k].removeAttribute('aria-invalid');
      return !msg;
    };
    form.addEventListener('input', function (e) {
      draft = read();
      if (RULES[e.target.name] && e.target.getAttribute('aria-invalid')) mark(e.target.name);
    });
    form.addEventListener('change', function (e) {
      draft = read();
      if (e.target.name === 'agree' && e.target.getAttribute('aria-invalid')) mark('agree');
    });

    var btn = form.querySelector('.thbf-send'), fail = form.querySelector('.thbf-fail');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (open.busy) return;
      var bad = Object.keys(RULES).filter(function (k) { return !mark(k); });
      if (bad.length) { el[bad[0]].focus(); return; }
      var finish = function (demo) {
        draft = null;
        form.outerHTML = '<div class="thbf-end" role="status" tabindex="-1">' + (demo ? '' : '<div class="thbf-tick"></div>') +
          '<h2>' + (demo ? f.demoDone : f.done) + '</h2><p>' + (demo ? f.demoDoneText : f.doneText) + '</p>' +
          '<button type="button" class="thbf-send">' + f.ok + '</button></div>';
        var end = back.querySelector('.thbf-end');
        end.querySelector('button').addEventListener('click', close);
        end.focus();
      };
      if (DEMO) { finish(true); return; }
      open.busy = true; btn.disabled = true; btn.textContent = f.sending; fail.hidden = true;
      var data = read(), now = JSON.stringify(data);
      if (now !== tried) { tried = now; tryId = newId(); }
      data.id = tryId;
      data.agree = true;
      data.fax = el.hp_x1.value;            // hidden from people; filled in = a bot, which the server does not store
      data.place = where; data.lang = l; data.page = HOST + location.pathname;   // which button, on which page
      send(data).then(function () {
        if (!data.fax) try { gtag('event', 'generate_lead', { location: where, form: 'booking' }); } catch (_) {}
        tried = ''; open.busy = false;
        finish(false);
      }, function () {
        track('lead_form_error', where);
        open.busy = false; btn.disabled = false; btn.textContent = f.send; fail.hidden = false; if (alt) alt.hidden = false;
      });
    });

    var alt = form.querySelector('.thbf-alt');
    if (alt) alt.addEventListener('click', function () { track('lead_form_go', where); goSurvey(); });
    mount(back, from, PHONE ? null : el.name);
    track('lead_form_open', where);
  }

  var leaving = 0;
  function goSurvey() {
    // phones and WeChat's own browser: same tab, so the back button returns to the page; desktop: a new tab
    if (PHONE || /MicroMessenger|wxwork/i.test(navigator.userAgent)) {
      // a very early tap would leave before the tracker has loaded and could send the events;
      // Baidu (touchigh.com only) sends them as pictures, which a page that is leaving drops, so it always gets a moment
      leaving = setTimeout(function () { leaving = 0; location.href = WEB_FORM_URL; },
        !window.google_tag_manager && performance.now() < 4000 ? 600 : window._hmt ? 300 : 0);
    } else window.open(WEB_FORM_URL, '_blank', 'noopener');
  }
  // capture phase, so the Calendly handlers on the same links never run on Chinese pages
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="calendly.com/a-touchigh"]');
    if (!a || !lang()) return;
    e.preventDefault();
    e.stopPropagation();
    if (leaving) return;
    // the phone menu closes itself on the link's click, which never gets there
    var head = a.closest('header'), menu = head && head.querySelector('.th-menu[aria-expanded="true"],.menu-btn[aria-expanded="true"]');
    if (menu) menu.click();
    // stopPropagation above also stops the link's own onclick (book()), so send its book_call_click here,
    // with the same location name, to keep one booking event across all languages
    var on = /book\(event,\s*'([^']+)'/.exec(a.getAttribute('onclick') || '');
    var where = on ? on[1] : (a.closest('footer') ? 'footer' : (a.closest('header,nav') ? 'nav' : 'page'));
    try { gtag('event', 'book_call_click', { location: where }); } catch (_) {}
    if (ready || (PUSH && window.fetch && window.Promise)) { showForm(a, where); return; }
    if (WEB_FORM_URL) {
      try { gtag('event', 'lead_form_go', { location: where }); } catch (_) {}
      goSurvey();
      return;
    }
    if (/MicroMessenger|wxwork/i.test(navigator.userAgent)) {
      try { gtag('event', 'lead_form_go', { location: where }); } catch (_) {}
      location.href = FORM_URL;
      return;
    }
    show(a, where);
  }, true);
})();
