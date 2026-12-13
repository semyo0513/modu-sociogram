/**
 * 모두의 학급 관계망 - GitHub Pages ↔ Apps Script 연결 다리
 *
 * Apps Script 안에서만 쓸 수 있는 google.script.run 을 GitHub Pages 에서도 똑같이 쓰도록
 * 흉내 냅니다. 그래서 화면 코드(google.script.run.withSuccessHandler(...).함수(...))를
 * 거의 고치지 않고 그대로 쓸 수 있습니다.
 *
 *  - 각 호출은 config.js 의 GAS_URL 로 fetch POST 를 보냅니다.
 *    본문: {"fn":"함수이름","args":[...]}, Content-Type: text/plain (브라우저 사전요청 없음)
 *  - 교사·슈퍼 기능을 부를 때는 로그인할 때 받은 세션 토큰을 마지막 인자로 자동으로 붙입니다.
 *  - 토큰은 sessionStorage(브라우저 탭을 닫으면 사라짐)에만 보관합니다. 비밀번호는 저장하지 않습니다.
 *  - 로그인이 끝났거나 없으면 로그인 화면으로 돌려보냅니다.
 */
(function () {
  "use strict";

  var CFG = window.MODU_CONFIG || {};
  var KEY = { token: "modu_token", role: "modu_role", teacherId: "currentTeacherId", teacherName: "modu_teacherName" };

  // 세션 토큰을 붙여서 보내야 하는 함수 (서버 Code.gs 에서도 토큰으로 권한을 다시 확인합니다)
  var TOKEN_FNS = {
    getTeacherMyClasses: 1, addTeacherClass: 1, deleteTeacherClass: 1, getTeacherDashboardData: 1,
    saveTeacherStudents: 1, saveTeacherQuestions: 1, generateStructuredPrompt: 1, runGeminiAnalysis: 1,
    getSuperAdminData: 1, saveSuperSettings: 1, updateSettings: 1
  };

  var PAGES = { student: "index.html", index: "index.html", admin: "admin.html", teacher: "admin.html",
    "super": "super.html", login: "login.html" };

  var AUTH_ERROR = /로그인 정보가 없습니다|로그인 시간이 지났습니다|교사 로그인이 필요합니다|슈퍼 관리자만/;
  var authRequired = false;

  // ---------- 보관함(sessionStorage) ----------
  function store(k, v) { try { if (v === null || v === undefined || v === "") sessionStorage.removeItem(k); else sessionStorage.setItem(k, String(v)); } catch (e) {} }
  function load(k) { try { return sessionStorage.getItem(k) || ""; } catch (e) { return ""; } }

  function baseUrl() {
    var href = window.location.href.split("#")[0].split("?")[0];
    return href.slice(0, href.lastIndexOf("/") + 1);
  }

  // ---------- 서버 호출 ----------
  function callServer(fn, args) {
    if (!CFG.GAS_URL || CFG.GAS_URL.indexOf("/exec") < 0) {
      return Promise.reject(new Error("js/config.js 의 GAS_URL(Apps Script 배포 주소)을 먼저 넣어 주세요."));
    }
    var controller = window.AbortController ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, CFG.REQUEST_TIMEOUT_MS || 60000) : null;
    return fetch(CFG.GAS_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ fn: fn, args: args }),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error("서버 응답 오류 (" + res.status + ")");
      return res.text();
    }).then(function (text) {
      var data;
      try { data = JSON.parse(text); }
      catch (e) { throw new Error("서버 응답을 읽지 못했습니다. Apps Script 배포가 '모든 사용자'로 열려 있는지 확인해 주세요."); }
      if (!data || data.ok !== true) throw new Error((data && data.error) || "알 수 없는 오류");
      return data.result;
    }, function (err) {
      if (err && err.name === "AbortError") throw new Error("서버 응답이 너무 늦습니다. 잠시 후 다시 시도해 주세요.");
      if (err instanceof TypeError) throw new Error("서버에 연결하지 못했습니다. 인터넷 연결과 GAS_URL 을 확인해 주세요.");
      throw err;
    }).finally(function () { if (timer) clearTimeout(timer); });
  }

  function toError(err) { return err instanceof Error ? err : new Error(String(err)); }

  // ---------- google.script.run 흉내 ----------
  function makeRunner(onSuccess, onFailure, userObj) {
    var base = {};
    return new Proxy(base, {
      get: function (_t, prop) {
        if (prop === "withSuccessHandler") return function (h) { return makeRunner(h, onFailure, userObj); };
        if (prop === "withFailureHandler") return function (h) { return makeRunner(onSuccess, h, userObj); };
        if (prop === "withUserObject") return function (o) { return makeRunner(onSuccess, onFailure, o); };
        if (typeof prop !== "string" || prop === "then") return undefined;

        // 화면 이동 주소는 GitHub Pages 주소를 돌려줍니다.
        if (prop === "getWebAppUrl") {
          return function () { setTimeout(function () { if (onSuccess) onSuccess(baseUrl(), userObj); }, 0); };
        }

        return function () {
          var args = Array.prototype.slice.call(arguments);
          if (TOKEN_FNS[prop]) {
            var token = load(KEY.token);
            if (!token) { handleAuthFailure("로그인 정보가 없습니다."); return; }
            args.push(token);
          }
          callServer(prop, args).then(function (result) {
            if (onSuccess) onSuccess(result, userObj);
          }).catch(function (err) {
            err = toError(err);
            if (AUTH_ERROR.test(err.message) && authRequired) { handleAuthFailure(err.message); return; }
            if (onFailure) onFailure(err, userObj); else console.error(err);
          });
        };
      }
    });
  }

  function handleAuthFailure(msg) {
    clearLogin();
    var role = authRequired === "super" ? "#super" : "";
    alert((msg || "로그인이 필요합니다.") + "\n로그인 화면으로 이동합니다.");
    window.location.replace(PAGES.login + role);
  }

  function clearLogin() {
    store(KEY.token, ""); store(KEY.role, ""); store(KEY.teacherId, ""); store(KEY.teacherName, "");
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  Object.defineProperty(window.google.script, "run", {
    configurable: true,
    get: function () { return makeRunner(null, null, undefined); }
  });

  // ---------- 화면에서 쓰는 도우미 ----------
  window.MODU = {
    /** 로그인 응답(res.token 등)을 보관합니다. 비밀번호는 보관하지 않습니다. */
    saveLogin: function (res, role) {
      if (!res || !res.token) throw new Error("로그인 응답에 세션 정보가 없습니다. Apps Script 의 Code.gs 를 최신본으로 바꿨는지 확인해 주세요.");
      store(KEY.token, res.token);
      store(KEY.role, role);
      store(KEY.teacherId, res.teacherId || "");
      store(KEY.teacherName, res.teacherName || (role === "super" ? "슈퍼 관리자" : ""));
    },

    /** 'student' | 'admin' | 'super' | 'login' 화면으로 이동 */
    go: function (view, extra) {
      var page = PAGES[view] || PAGES.student;
      window.location.href = page + (extra || "");
    },

    /**
     * 로그인한 사람만 볼 수 있는 화면 맨 위에서 부릅니다.
     * role: 'teacher' (교사 또는 슈퍼) | 'super' (슈퍼만)
     * 조건이 맞지 않으면 로그인 화면으로 보내고 null 을 돌려줍니다.
     */
    requireLogin: function (role) {
      authRequired = role || "teacher";
      var token = load(KEY.token), myRole = load(KEY.role);
      var ok = !!token && (role === "super" ? myRole === "super" : (myRole === "teacher" || myRole === "super"));
      if (!ok) {
        window.location.replace(PAGES.login + (role === "super" ? "#super" : ""));
        return null;
      }
      return { role: myRole, teacherId: load(KEY.teacherId), teacherName: load(KEY.teacherName) };
    },

    /** 로그아웃: 서버 세션을 지우고 로그인 화면으로 */
    logout: function () {
      var token = load(KEY.token);
      clearLogin();
      var done = function () { window.location.href = PAGES.login; };
      if (token) callServer("logoutSession", [token]).then(done, done); else done();
    },

    session: function () {
      return { role: load(KEY.role), teacherId: load(KEY.teacherId), teacherName: load(KEY.teacherName), hasToken: !!load(KEY.token) };
    }
  };
})();
