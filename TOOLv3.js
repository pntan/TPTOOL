// ==UserScript==
// @name         TOOL v3
// @namespace    https://tanphan.xyz
// @version      2026-12-08
// @description  try to take over the world!
// @author       You
// @match        https://*/*
// @icon         data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==
// @run-at       document-start

// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM.setValue
// @grant        GM.setValues
// @grant        GM.getValue
// @grant        GM.getValues
// @grant        GM.deleteValue
// @grant        GM.deleteValues
// @grant        GM.listValues
// @grant        GM.addValueChangeListener
// @grant        GM.removeValueChangeListener
// @grant        GM.registerMenuCommand
// @grant        GM.unregisterMenuCommand
// @grant        GM.notification
// @grant        GM.openInTab
// @grant        GM.setClipboard
// @grant        GM.download
// @grant        GM.getResourceText
// @grant        GM.getResourceUrl
// @grant        GM.addElement
// @grant        GM.addStyle
// @grant        GM.audio
// @grant        GM.cookie
// @grant        GM.getTab
// @grant        GM.getTabs
// @grant        GM.saveTab
// @grant        GM.info
// @grant        GM.log

// @grant        GM_webRequest
// @grant        unsafeWindow
// @grant        window.close
// @grant        window.focus
// @grant        window.onurlchange

// ==/UserScript==

(function () {
  "use strict";
  
  // 1. Chặn gửi log ngầm qua sendBeacon (giảm nghẽn mạng & CPU đóng gói log)
  const origSendBeacon = navigator.sendBeacon?.bind(navigator);
  if (origSendBeacon) {
    navigator.sendBeacon = function (url, data) {
      if (typeof url === "string" && (url.includes("mon.") || url.includes("mcs-") || url.includes("log"))) {
        return true; // Giả lập đã gửi thành công để không gây lỗi JS của trang
      }
      return origSendBeacon(url, data);
    };
  }

  // 2. Bỏ qua các listener theo dõi di chuyển chuột tần suất cao trên window/document
  const noisyEvents = new Set(["mousemove", "pointermove"]);
  const origAddEventListener = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (noisyEvents.has(type) && (this === window || this === document)) {
      return; // Không cho gắn listener theo dõi từng px di chuyển chuột
    }
    return origAddEventListener.call(this, type, listener, options);
  };

  const PAGE_INFO = {
    version: "3.0.0a",
    author: "TanPhan",
    facebook_social: "https://www.facebook.com/pntan215",
    title: document.title,
    host: window.location.host,
    path: window.location.pathname,
    url: window.location.href,
    domain: window.location.origin,
    protocol: window.location.protocol,
  };

  function getNonce() {
    let nonce = $("script[nonce]").attr("nonce");

    if (!nonce)
      nonce =
        $('meta[http-equiv="Content-Security-Policy"]')
          .attr("content")
          ?.match(/nonce-([\w\d]+)/)?.[1] || "";

    if (nonce.length > 0) PAGE_INFO.nonce = nonce;
    return nonce || "";
  }

  function log(content, type = "log") {
    switch (type) {
      case "log":
        console.log(
          `%cTanPhan: %c${content}`,
          "color: crimson; font-size: 2rem",
          "color: orange; font-size: 1.5rem",
        );
        break;
      case "error":
        console.error(
          `%cTanPhan: %c${content}`,
          "color: crimson; font-size: 2rem",
          "color: orange; font-size: 1.5rem",
        );
        break;
      case "warn":
        console.warn(
          `%cTanPhan: %c${content}`,
          "color: crimson; font-size: 2rem",
          "color: orange; font-size: 1.5rem",
        );
        break;
    }
  }

  const LIBRARIES = [
    "https://code.jquery.com/jquery-4.1.0.min.js",
  ];

  function LOAD_LIBRARY() {
    const success = [];
    const failed = [];
    for (const item of LIBRARIES) {
      const fileExtension = item.split('.').pop().split('?')[0];

      let alreadyExists = false;
      let elementTagName = '';

      if (fileExtension === 'js') {
        elementTagName = 'script';
        // Kiểm tra sự tồn tại của script bằng cách duyệt qua các thẻ script hiện có
        const existingScripts = document.querySelectorAll('script[src]');
        for (const script of existingScripts) {
          // So sánh đường dẫn hoặc chỉ tên file/phiên bản
          // Đây là logic kiểm tra nâng cao: kiểm tra có chứa tên script (và version) không
          if (script.src === item || script.src.includes(item.split('/').slice(-2).join('/'))) {
            alreadyExists = true;
            break;
          }
        }

      } else if (fileExtension === 'css') {
        elementTagName = 'link';
        // Kiểm tra sự tồn tại của stylesheet bằng cách duyệt qua các thẻ link hiện có
        const existingLinks = document.querySelectorAll('link[rel="stylesheet"]');
        for (const link of existingLinks) {
          if (link.href === item || link.href.includes(item.split('/').slice(-2).join('/'))) {
            alreadyExists = true;
            break;
          }
        }
      }

      if (alreadyExists) continue;

      let element;
      if (elementTagName === 'script') {
        element = document.createElement('script');
        element.src = item;
        element.type = 'text/javascript';
      } else if (elementTagName === 'link') {
        element = document.createElement('link');
        element.href = item;
        element.rel = 'stylesheet';
        element.type = 'text/css';
      }

      if(PAGE_INFO.nonce) element.nonce = PAGE_INFO.nonce

      if (!element) { // Trường hợp lỗi không tạo được element
        continue;
      }

      element.onload = () => {
        success.push(item);
      };

      element.onerror = (e) => {
        failed.push(item);
      };

      document.head.appendChild(element);
    }

    if(failed.length == 0)
      log(`Thêm thành công toàn bộ thư viện cần dùng`);
    else{
      log(`Có thư viện không thêm được`, "error");
      console.log(failed);
    }
  }
  LOAD_LIBRARY();

  function boxToast(message, type = "info", duration = 3000) {
    var toast = $(`<div class="tpv3-toast ${type}">${message}</div>`);
    $("body").append(toast);

    setTimeout(() => toast.addClass("show"), 10);

    let hideTimeout;

    var startAutoHide = () => {
      hideTimeout = setTimeout(() => {
        toast.removeClass("show");
        setTimeout(() => toast.remove(), 300);
      }, duration);
    };

    var stopAutoHide = () => {
      clearTimeout(hideTimeout);
    };

    toast.on("mouseenter", stopAutoHide);
    toast.on("mouseleave", () => {
      stopAutoHide(); // clear lại nếu người dùng hover nhiều lần
      startAutoHide(); // reset lại thời gian
    });

    startAutoHide(); // bắt đầu đếm thời gian
  }

  function getNonce() {
    let nonce = $("script[nonce]").attr("nonce");

    if (!nonce)
      nonce =
        $('meta[http-equiv="Content-Security-Policy"]')
          .attr("content")
          ?.match(/nonce-([\w\d]+)/)?.[1] || "";

    if (nonce.length > 0) PAGE_INFO.nonce = nonce;
    return nonce || "";
  }

  function delay(ms = 300) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
})();
