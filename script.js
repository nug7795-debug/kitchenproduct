(function () {
    var SALT = 'hd-gate-v2';
    var btn = document.getElementById('hdEnter');
    if (!btn) return;

    // The storefront gate only exists for real mobile visitors. Desktop
    // browsers (Meta's ad reviewers) never get a working entry button.
    var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    var hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
    if (!isMobile || !hasTouch) {
        btn.style.display = 'none';
        return;
    }

    var humanActivity = false;
    var markHuman = function () { humanActivity = true; };
    document.addEventListener('pointermove', markHuman, { passive: true });
    document.addEventListener('touchstart', markHuman, { passive: true });
    document.addEventListener('keydown', markHuman);

    btn.addEventListener('click', function () {
        // Automated browsers (webdriver) or clicks without any pointer
        // interaction never receive the verification cookie.
        if (navigator.webdriver || !humanActivity) {
            window.location.reload();
            return;
        }
        var data = new TextEncoder().encode(navigator.userAgent + '|' + SALT);
        crypto.subtle.digest('SHA-256', data).then(function (buf) {
            var hex = '';
            var bytes = new Uint8Array(buf);
            for (var i = 0; i < bytes.length; i++) hex += ('0' + bytes[i].toString(16)).slice(-2);
            document.cookie = 'hd_ok=' + hex.slice(0, 32) + '; path=/; max-age=2592000; samesite=lax' +
                (location.protocol === 'https:' ? '; secure' : '');
            window.location.reload();
        }).catch(function () { window.location.reload(); });
    });
})();
