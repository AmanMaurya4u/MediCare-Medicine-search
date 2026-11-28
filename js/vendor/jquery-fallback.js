/**
 * Lightweight jQuery-compatible fallback when offline or CDN is unreachable.
 * Activates only if window.jQuery is not already loaded.
 */
(function (global) {
  if (global.jQuery) {
    return;
  }

  function JQCollection(elements) {
    this.elements = elements || [];
    this.length = this.elements.length;
    for (var i = 0; i < this.elements.length; i++) {
      this[i] = this.elements[i];
    }
  }

  function toElements(selector, context) {
    if (!selector) return [];
    if (selector instanceof JQCollection) return selector.elements;
    if (selector === global || selector === document || selector.nodeType) {
      return [selector];
    }
    if (Array.isArray(selector)) return selector;
    if (typeof selector === 'string') {
      var trimmed = selector.trim();
      if (trimmed.charAt(0) === '<') {
        var tpl = document.createElement('template');
        tpl.innerHTML = trimmed;
        return Array.prototype.slice.call(tpl.content.children);
      }
      var root = context || document;
      return Array.prototype.slice.call(root.querySelectorAll(trimmed));
    }
    return [];
  }

  function $(selector, context) {
    if (typeof selector === 'function') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', selector);
      } else {
        selector($);
      }
      return new JQCollection([document]);
    }
    return new JQCollection(toElements(selector, context));
  }

  JQCollection.prototype.each = function (fn) {
    for (var i = 0; i < this.elements.length; i++) {
      if (fn.call(this.elements[i], i, this.elements[i]) === false) break;
    }
    return this;
  };

  JQCollection.prototype.on = function (events, selectorOrHandler, maybeHandler) {
    var eventList = events.split(/\s+/);
    var delegate = typeof selectorOrHandler === 'string' ? selectorOrHandler : null;
    var handler = delegate ? maybeHandler : selectorOrHandler;

    return this.each(function () {
      var el = this;
      if (!el.__jqListeners) el.__jqListeners = [];
      eventList.forEach(function (evName) {
        var baseEvent = evName.split('.')[0];
        var wrapped = function (e) {
          if (delegate) {
            var target = e.target && e.target.closest ? e.target.closest(delegate) : null;
            if (target && el.contains(target)) {
              handler.call(target, e);
            }
          } else {
            handler.call(el, e);
          }
        };
        el.__jqListeners.push({ evName: evName, baseEvent: baseEvent, wrapped: wrapped });
        el.addEventListener(baseEvent, wrapped);
      });
    });
  };

  JQCollection.prototype.off = function (events) {
    var eventList = events ? events.split(/\s+/) : null;
    return this.each(function () {
      var el = this;
      if (!el.__jqListeners) return;
      el.__jqListeners = el.__jqListeners.filter(function (entry) {
        if (!eventList || eventList.indexOf(entry.evName) !== -1 || eventList.indexOf(entry.baseEvent) !== -1) {
          el.removeEventListener(entry.baseEvent, entry.wrapped);
          return false;
        }
        return true;
      });
    });
  };

  JQCollection.prototype.trigger = function (eventName) {
    return this.each(function () {
      var ev = new Event(eventName, { bubbles: true, cancelable: true });
      this.dispatchEvent(ev);
    });
  };

  JQCollection.prototype.html = function (val) {
    if (val === undefined) return this.elements[0] ? this.elements[0].innerHTML : '';
    return this.each(function () { this.innerHTML = val; });
  };

  JQCollection.prototype.text = function (val) {
    if (val === undefined) return this.elements[0] ? this.elements[0].textContent : '';
    return this.each(function () { this.textContent = val; });
  };

  JQCollection.prototype.val = function (val) {
    if (val === undefined) return this.elements[0] ? this.elements[0].value : '';
    return this.each(function () { this.value = val; });
  };

  JQCollection.prototype.attr = function (name, val) {
    if (val === undefined) return this.elements[0] ? this.elements[0].getAttribute(name) : undefined;
    return this.each(function () {
      if (val === null) this.removeAttribute(name);
      else this.setAttribute(name, val);
    });
  };

  JQCollection.prototype.prop = function (name, val) {
    if (val === undefined) return this.elements[0] ? this.elements[0][name] : undefined;
    return this.each(function () { this[name] = val; });
  };

  JQCollection.prototype.data = function (key, val) {
    if (val === undefined) {
      var el = this.elements[0];
      if (!el) return undefined;
      var raw = el.getAttribute('data-' + key);
      if (raw === 'true') return true;
      if (raw === 'false') return false;
      if (raw !== null && raw !== '' && !isNaN(raw)) return Number(raw);
      return raw;
    }
    return this.each(function () { this.setAttribute('data-' + key, val); });
  };

  JQCollection.prototype.addClass = function (cls) {
    var parts = cls.trim().split(/\s+/);
    return this.each(function () {
      var list = this.classList;
      parts.forEach(function (c) { if (c) list.add(c); });
    });
  };

  JQCollection.prototype.removeClass = function (cls) {
    var parts = cls.trim().split(/\s+/);
    return this.each(function () {
      var list = this.classList;
      parts.forEach(function (c) { if (c) list.remove(c); });
    });
  };

  JQCollection.prototype.toggleClass = function (cls, force) {
    var parts = cls.trim().split(/\s+/);
    return this.each(function () {
      var list = this.classList;
      parts.forEach(function (c) {
        if (!c) return;
        if (force === undefined) list.toggle(c);
        else list.toggle(c, !!force);
      });
    });
  };

  JQCollection.prototype.hasClass = function (cls) {
    return this.elements[0] ? this.elements[0].classList.contains(cls) : false;
  };

  JQCollection.prototype.show = function () {
    return this.each(function () { this.style.display = ''; });
  };

  JQCollection.prototype.hide = function () {
    return this.each(function () { this.style.display = 'none'; });
  };

  JQCollection.prototype.empty = function () {
    return this.each(function () { this.innerHTML = ''; });
  };

  JQCollection.prototype.append = function (content) {
    return this.each(function () {
      if (typeof content === 'string') {
        this.insertAdjacentHTML('beforeend', content);
      } else if (content instanceof JQCollection) {
        var self = this;
        content.elements.forEach(function (node) { self.appendChild(node); });
      } else if (content && content.nodeType) {
        this.appendChild(content);
      }
    });
  };

  JQCollection.prototype.find = function (sel) {
    var found = [];
    this.elements.forEach(function (el) {
      Array.prototype.push.apply(found, Array.prototype.slice.call(el.querySelectorAll(sel)));
    });
    return new JQCollection(found);
  };

  JQCollection.prototype.closest = function (sel) {
    var el = this.elements[0];
    var match = el && el.closest ? el.closest(sel) : null;
    return new JQCollection(match ? [match] : []);
  };

  JQCollection.prototype.is = function (sel) {
    var el = this.elements[0];
    if (!el) return false;
    if (sel === ':checked') return !!el.checked;
    if (sel === ':visible') return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    return el.matches ? el.matches(sel) : false;
  };

  JQCollection.prototype.focus = function () {
    if (this.elements[0]) this.elements[0].focus();
    return this;
  };

  JQCollection.prototype.remove = function () {
    return this.each(function () {
      if (this.parentNode) this.parentNode.removeChild(this);
    });
  };

  JQCollection.prototype.scrollTop = function () {
    if (this.elements[0] === global) return global.scrollY || document.documentElement.scrollTop || 0;
    return this.elements[0] ? this.elements[0].scrollTop : 0;
  };

  $.ajax = function (opts) {
    var url = opts.url;
    var method = (opts.method || opts.type || 'GET').toUpperCase();
    var headers = opts.headers || {};

    return fetch(url, { method: method, headers: headers })
      .then(function (res) {
        if (!res.ok) {
          throw new Error('HTTP ' + res.status + ' ' + res.statusText);
        }
        return opts.dataType === 'text' ? res.text() : res.json();
      })
      .then(function (data) {
        if (typeof opts.success === 'function') opts.success(data, 'success', null);
        if (typeof opts.complete === 'function') opts.complete(null, 'success');
        return data;
      })
      .catch(function (err) {
        if (typeof opts.error === 'function') opts.error(null, 'error', err.message || err);
        if (typeof opts.complete === 'function') opts.complete(null, 'error');
        return Promise.reject(err);
      });
  };

  $.getJSON = function (url, successFn) {
    return $.ajax({ url: url, method: 'GET', dataType: 'json', success: successFn });
  };

  $.extend = function (target) {
    var out = target || {};
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      Object.keys(src).forEach(function (k) { out[k] = src[k]; });
    }
    return out;
  };

  global.$ = global.jQuery = $;
})(window);
