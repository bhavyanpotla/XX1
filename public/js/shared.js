/**
 * VEdu shared client helpers — plain-JS ports of lib/languages.ts,
 * lib/tracker.ts, lib/speech.ts, lib/sarvamSpeak.ts, lib/classroomChannel.ts
 * and lib/pdfText.ts. Everything hangs off window.VEdu so pages can use it
 * without a bundler.
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ *
   * Languages (lib/languages.ts)
   * ------------------------------------------------------------------ */
  var LANGUAGES = [
    { code: "en", name: "English", native: "English" },
    { code: "hi", name: "Hindi", native: "हिन्दी" },
    { code: "bn", name: "Bengali", native: "বাংলা" },
    { code: "mr", name: "Marathi", native: "मराठी" },
    { code: "te", name: "Telugu", native: "తెలుగు" },
    { code: "ta", name: "Tamil", native: "தமிழ்" },
    { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
    { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  ];

  /* ------------------------------------------------------------------ *
   * Activity tracker (lib/tracker.ts)
   * ------------------------------------------------------------------ */
  var STORAGE_KEY = "vedu_events";

  function getEvents() {
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return [];
      var parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function trackEvent(event) {
    try {
      var events = getEvents();
      events.push({
        type: event.type,
        language: event.language,
        topic: event.topic,
        score: event.score,
        total: event.total,
        ts: event.ts || Date.now(),
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
      window.dispatchEvent(new Event("vedu-events-updated"));
    } catch (error) {
      console.error("Unable to save activity:", error);
    }
  }

  /* ------------------------------------------------------------------ *
   * Speech recognition + speech synthesis (lib/speech.ts)
   * ------------------------------------------------------------------ */
  var LANGUAGE_LOCALES = {
    en: "en-IN", hi: "hi-IN", bn: "bn-IN", mr: "mr-IN",
    te: "te-IN", ta: "ta-IN", gu: "gu-IN", kn: "kn-IN",
  };

  function startRecognition(options) {
    var lang = options.lang;
    var onFinal = options.onFinal || function () {};
    var onInterim = options.onInterim || function () {};
    var onError = options.onError || function () {};

    var SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      onError(
        "Speech recognition is not supported in this browser. Please use Google Chrome."
      );
      return function () {};
    }

    var recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    var stopped = false;
    var restartTimer = null;

    function start() {
      if (stopped) return;
      try {
        recognition.start();
      } catch (e) {
        /* Recognition may already be running. */
      }
    }

    recognition.onresult = function (event) {
      var interim = [];
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var result = event.results[i];
        var transcript = result[0] && result[0].transcript ? result[0].transcript.trim() : "";
        if (!transcript) continue;
        if (result.isFinal) onFinal(transcript);
        else interim.push(transcript);
      }
      onInterim(interim.join(" "));
    };

    recognition.onerror = function (event) {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        stopped = true;
      }
      if (event.error !== "no-speech" && event.error !== "aborted") {
        onError(event.error);
      }
    };

    recognition.onend = function () {
      onInterim("");
      if (!stopped) restartTimer = setTimeout(start, 500);
    };

    start();

    return function () {
      stopped = true;
      if (restartTimer) clearTimeout(restartTimer);
      try {
        recognition.stop();
      } catch (e) {
        /* Recognition may already have stopped. */
      }
    };
  }

  function speakWithBrowser(text, langCode) {
    if (!("speechSynthesis" in window) || !text.trim()) return false;

    var voices = window.speechSynthesis.getVoices();
    var locale = LANGUAGE_LOCALES[langCode] || "en-IN";
    var code = String(langCode).toLowerCase();

    var voice =
      voices.find(function (item) {
        return item.lang.toLowerCase() === locale.toLowerCase();
      }) ||
      voices.find(function (item) {
        return item.lang.toLowerCase().indexOf(code + "-") === 0;
      }) ||
      voices.find(function (item) {
        return item.lang.toLowerCase() === code;
      });

    if (!voice) return false;

    var utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.voice = voice;
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);
    return true;
  }

  /* ------------------------------------------------------------------ *
   * Sarvam TTS with browser fallback (lib/sarvamSpeak.ts)
   * ------------------------------------------------------------------ */
  var speakQueue = Promise.resolve();

  function browserSpeak(text, lang) {
    return new Promise(function (resolve) {
      if (!("speechSynthesis" in window)) return resolve();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = LANGUAGE_LOCALES[lang] || "en-IN";
      u.onend = function () { resolve(); };
      u.onerror = function () { resolve(); };
      window.speechSynthesis.speak(u);
    });
  }

  function playSarvam(text, lang) {
    return fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text, lang: lang }),
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok || !data.audio) throw new Error("tts failed");
          return new Promise(function (resolve, reject) {
            var audio = new Audio("data:audio/wav;base64," + data.audio);
            audio.onended = function () { resolve(); };
            audio.onerror = function () { reject(new Error("play failed")); };
            audio.play().catch(reject);
          });
        });
      })
      .catch(function () {
        return browserSpeak(text, lang);
      });
  }

  function speak(text, lang) {
    if (!text || !text.trim()) return false;
    speakQueue = speakQueue.then(function () {
      return playSarvam(text, lang);
    });
    return true;
  }

  function stopSpeaking() {
    speakQueue = Promise.resolve();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  /* ------------------------------------------------------------------ *
   * Classroom broadcast channel (lib/classroomChannel.ts)
   * ------------------------------------------------------------------ */
  var CHANNEL_NAME = "vedu-classroom";
  var channel = null;

  function getChannel() {
    if (!("BroadcastChannel" in window)) return null;
    if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
    return channel;
  }

  function sendMessage(message) {
    var active = getChannel();
    if (!active) {
      console.error("BroadcastChannel is not supported in this browser.");
      return;
    }
    active.postMessage(message);
  }

  function subscribe(callback) {
    var active = getChannel();
    if (!active) return function () {};

    function handler(event) {
      var message = event.data;
      if (!message || typeof message !== "object") return;
      if (message.type === "clear") {
        callback(message);
        return;
      }
      if (
        message.type === "sentence" &&
        typeof message.text === "string" &&
        typeof message.ts === "number"
      ) {
        callback(message);
      }
    }

    active.addEventListener("message", handler);
    return function () {
      active.removeEventListener("message", handler);
    };
  }

  /* ------------------------------------------------------------------ *
   * PDF text extraction (lib/pdfText.ts) — pdf.js from a CDN
   * ------------------------------------------------------------------ */
  var PDFJS_VERSION = "4.10.38";
  var pdfjsPromise = null;

  function loadPdfJs() {
    if (!pdfjsPromise) {
      pdfjsPromise = import(
        "https://unpkg.com/pdfjs-dist@" + PDFJS_VERSION + "/build/pdf.min.mjs"
      ).then(function (mod) {
        mod.GlobalWorkerOptions.workerSrc =
          "https://unpkg.com/pdfjs-dist@" + PDFJS_VERSION + "/build/pdf.worker.min.mjs";
        return mod;
      });
    }
    return pdfjsPromise;
  }

  function extractPages(file) {
    return loadPdfJs().then(function (pdfjsLib) {
      return file.arrayBuffer().then(function (arrayBuffer) {
        return pdfjsLib.getDocument({ data: arrayBuffer }).promise.then(function (pdf) {
          var pages = [];
          var chain = Promise.resolve();

          for (var pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            (function (n) {
              chain = chain.then(function () {
                return pdf.getPage(n).then(function (page) {
                  return page.getTextContent().then(function (textContent) {
                    var lastY = null;
                    var lines = [];
                    var currentLine = "";

                    textContent.items.forEach(function (item) {
                      if (!("str" in item)) return;
                      var str = item.str;
                      var y = Array.isArray(item.transform) ? item.transform[5] : null;

                      if (lastY !== null && y !== null && Math.abs(y - lastY) > 5) {
                        if (currentLine.trim()) lines.push(currentLine.trim());
                        currentLine = str;
                      } else {
                        currentLine +=
                          currentLine && !/\s$/.test(currentLine) && str.charAt(0) !== " "
                            ? " " + str
                            : str;
                      }

                      if (y !== null) lastY = y;
                    });

                    if (currentLine.trim()) lines.push(currentLine.trim());
                    pages.push(lines.join("\n"));
                  });
                });
              });
            })(pageNum);
          }

          return chain.then(function () {
            return pages;
          });
        });
      });
    });
  }

  function chunkText(text, maxChars) {
    maxChars = maxChars || 1500;
    var cleaned = text.trim();
    if (!cleaned) return [];
    if (cleaned.length <= maxChars) return [cleaned];

    var chunks = [];
    var paragraphs = cleaned.split(/\n+/);
    var current = "";

    function pushCurrent() {
      if (current.trim()) {
        chunks.push(current.trim());
        current = "";
      }
    }

    paragraphs.forEach(function (para) {
      var trimmedPara = para.trim();
      if (!trimmedPara) return;

      if (trimmedPara.length > maxChars) {
        pushCurrent();
        var sentences = trimmedPara.match(/[^.!?।]+[.!?।]*\s*/g) || [trimmedPara];

        sentences.forEach(function (sentence) {
          if (sentence.length > maxChars) {
            pushCurrent();
            for (var i = 0; i < sentence.length; i += maxChars) {
              chunks.push(sentence.slice(i, i + maxChars).trim());
            }
          } else if ((current + " " + sentence).trim().length > maxChars) {
            pushCurrent();
            current = sentence;
          } else {
            current = current ? current + " " + sentence : sentence;
          }
        });
        pushCurrent();
      } else if ((current + "\n" + trimmedPara).trim().length > maxChars) {
        pushCurrent();
        current = trimmedPara;
      } else {
        current = current ? current + "\n" + trimmedPara : trimmedPara;
      }
    });

    pushCurrent();
    return chunks;
  }

  /* ------------------------------------------------------------------ *
   * Tiny DOM helpers used across the pages
   * ------------------------------------------------------------------ */
  function el(tag, className, html) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  window.VEdu = {
    LANGUAGES: LANGUAGES,
    getEvents: getEvents,
    trackEvent: trackEvent,
    startRecognition: startRecognition,
    speakWithBrowser: speakWithBrowser,
    speak: speak,
    stopSpeaking: stopSpeaking,
    sendMessage: sendMessage,
    subscribe: subscribe,
    extractPages: extractPages,
    chunkText: chunkText,
    el: el,
    esc: esc,
  };
})();
