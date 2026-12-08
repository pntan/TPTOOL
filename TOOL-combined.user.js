// ==UserScript==
// @name         Công Cụ Hỗ Trợ GITHUB
// @namespace    http://tampermonkey.net/
// @version      2026-12-08
// @description  Bộ công cụ tích hợp các chức năng hỗ trợ cho sàn TMĐT
// @author       TanPhan
// @match        https://*/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=http://anonymouse.org/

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

// @connect      raw.githubusercontent.com
// @connect      *
// ==/UserScript==

(async function () {
    'use strict';

    // Chống chạy trùng trên cùng một frame
    if (window.__TPTOOL_BOOTSTRAPPED__) return;
    window.__TPTOOL_BOOTSTRAPPED__ = true;

    const RAW_URL = 'https://raw.githubusercontent.com/pntan/TPTOOL/main/TOOL.js';
    const CACHE_KEY = 'tptool_cached_code';
    const META_KEY = 'tptool_last_sync';
    const SYNC_INTERVAL_MS = 2 * 60 * 1000; // Đồng bộ tối đa mỗi 2 phút/lần

    function runCode(code, sourceLabel) {
        if (!code || typeof code !== 'string') return false;
        try {
            new Function(code)();
            console.log(`[TOOL] Đã khởi chạy thành công (${sourceLabel}).`);
            return true;
        } catch (e) {
            console.error(`[TOOL] Lỗi thực thi (${sourceLabel}):`, e);
            return false;
        }
    }

    function fetchLatestCode() {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: `${RAW_URL}?nocache=${Date.now()}`,
                timeout: 8000,
                onload: (res) => {
                    if (res.status >= 200 && res.status < 300 && res.responseText?.trim()) {
                        resolve(res.responseText);
                    } else {
                        reject(new Error(`HTTP ${res.status}`));
                    }
                },
                onerror: (err) => reject(err),
                ontimeout: () => reject(new Error('Request timeout'))
            });
        });
    }

    // Thêm nút ép cập nhật thủ công ngay trong menu icon Tampermonkey
    GM.registerMenuCommand('🔄 Cập nhật TOOL.js ngay từ GitHub', async () => {
        try {
            const freshCode = await fetchLatestCode();
            await GM.setValue(CACHE_KEY, freshCode);
            await GM.setValue(META_KEY, Date.now());
            alert('[TOOL] Đã tải bản mới nhất! Tải lại trang (F5) để áp dụng.');
        } catch (err) {
            alert('[TOOL] Cập nhật thất bại: ' + (err?.message || 'Lỗi mạng'));
        }
    });

    const cachedCode = await GM.getValue(CACHE_KEY, '');
    const lastSync = await GM.getValue(META_KEY, 0);
    const isExpired = Date.now() - lastSync > SYNC_INTERVAL_MS;

    // 1. Nếu đã có cache: chạy ngay lập tức cho mượt, sau đó check update ngầm nếu quá 2 phút
    if (cachedCode) {
        runCode(cachedCode, 'Cache cục bộ');
        if (isExpired) {
            fetchLatestCode()
                .then(async (freshCode) => {
                    if (freshCode !== cachedCode) {
                        await GM.setValue(CACHE_KEY, freshCode);
                        console.log('[TOOL] Đã lưu bản cập nhật mới cho lần tải trang sau.');
                    }
                    await GM.setValue(META_KEY, Date.now());
                })
                .catch((err) => console.warn('[TOOL] Bỏ qua sync ngầm:', err));
        }
        return;
    }

    // 2. Lần đầu cài chưa có cache: tải trực tiếp từ GitHub rồi chạy và lưu cache
    try {
        const freshCode = await fetchLatestCode();
        if (runCode(freshCode, 'GitHub lần đầu')) {
            await GM.setValue(CACHE_KEY, freshCode);
            await GM.setValue(META_KEY, Date.now());
        }
    } catch (err) {
        console.error('[TOOL] Không thể tải TOOL.js lần đầu:', err);
    }
})();
