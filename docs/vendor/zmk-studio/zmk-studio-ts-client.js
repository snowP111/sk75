var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/@protobufjs/aspromise/index.js
var require_aspromise = __commonJS({
  "node_modules/@protobufjs/aspromise/index.js"(exports, module) {
    "use strict";
    module.exports = asPromise;
    function asPromise(fn, ctx) {
      var params = new Array(arguments.length - 1), offset = 0, index = 2, pending = true;
      while (index < arguments.length)
        params[offset++] = arguments[index++];
      return new Promise(function executor(resolve, reject) {
        params[offset] = function callback(err) {
          if (pending) {
            pending = false;
            if (err)
              reject(err);
            else {
              var params2 = new Array(arguments.length - 1), offset2 = 0;
              while (offset2 < params2.length)
                params2[offset2++] = arguments[offset2];
              resolve.apply(null, params2);
            }
          }
        };
        try {
          fn.apply(ctx || null, params);
        } catch (err) {
          if (pending) {
            pending = false;
            reject(err);
          }
        }
      });
    }
  }
});

// node_modules/@protobufjs/base64/index.js
var require_base64 = __commonJS({
  "node_modules/@protobufjs/base64/index.js"(exports) {
    "use strict";
    var base64 = exports;
    base64.length = function length(string) {
      var p = string.length;
      if (!p)
        return 0;
      var n = 0;
      while (--p % 4 > 1 && string.charAt(p) === "=")
        ++n;
      return Math.ceil(string.length * 3) / 4 - n;
    };
    var b64 = new Array(64);
    var s64 = new Array(123);
    for (i = 0; i < 64; )
      s64[b64[i] = i < 26 ? i + 65 : i < 52 ? i + 71 : i < 62 ? i - 4 : i - 59 | 43] = i++;
    var i;
    base64.encode = function encode(buffer, start, end) {
      var parts = null, chunk = [];
      var i2 = 0, j = 0, t;
      while (start < end) {
        var b = buffer[start++];
        switch (j) {
          case 0:
            chunk[i2++] = b64[b >> 2];
            t = (b & 3) << 4;
            j = 1;
            break;
          case 1:
            chunk[i2++] = b64[t | b >> 4];
            t = (b & 15) << 2;
            j = 2;
            break;
          case 2:
            chunk[i2++] = b64[t | b >> 6];
            chunk[i2++] = b64[b & 63];
            j = 0;
            break;
        }
        if (i2 > 8191) {
          (parts || (parts = [])).push(String.fromCharCode.apply(String, chunk));
          i2 = 0;
        }
      }
      if (j) {
        chunk[i2++] = b64[t];
        chunk[i2++] = 61;
        if (j === 1)
          chunk[i2++] = 61;
      }
      if (parts) {
        if (i2)
          parts.push(String.fromCharCode.apply(String, chunk.slice(0, i2)));
        return parts.join("");
      }
      return String.fromCharCode.apply(String, chunk.slice(0, i2));
    };
    var invalidEncoding = "invalid encoding";
    base64.decode = function decode(string, buffer, offset) {
      var start = offset;
      var j = 0, t;
      for (var i2 = 0; i2 < string.length; ) {
        var c = string.charCodeAt(i2++);
        if (c === 61 && j > 1)
          break;
        if ((c = s64[c]) === void 0)
          throw Error(invalidEncoding);
        switch (j) {
          case 0:
            t = c;
            j = 1;
            break;
          case 1:
            buffer[offset++] = t << 2 | (c & 48) >> 4;
            t = c;
            j = 2;
            break;
          case 2:
            buffer[offset++] = (t & 15) << 4 | (c & 60) >> 2;
            t = c;
            j = 3;
            break;
          case 3:
            buffer[offset++] = (t & 3) << 6 | c;
            j = 0;
            break;
        }
      }
      if (j === 1)
        throw Error(invalidEncoding);
      return offset - start;
    };
    base64.test = function test(string) {
      return /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(string);
    };
  }
});

// node_modules/@protobufjs/eventemitter/index.js
var require_eventemitter = __commonJS({
  "node_modules/@protobufjs/eventemitter/index.js"(exports, module) {
    "use strict";
    module.exports = EventEmitter;
    function EventEmitter() {
      this._listeners = /* @__PURE__ */ Object.create(null);
    }
    EventEmitter.prototype.on = function on(evt, fn, ctx) {
      (this._listeners[evt] || (this._listeners[evt] = [])).push({
        fn,
        ctx: ctx || this
      });
      return this;
    };
    EventEmitter.prototype.off = function off(evt, fn) {
      if (evt === void 0)
        this._listeners = /* @__PURE__ */ Object.create(null);
      else {
        if (fn === void 0)
          this._listeners[evt] = [];
        else {
          var listeners = this._listeners[evt];
          if (!listeners)
            return this;
          for (var i = 0; i < listeners.length; )
            if (listeners[i].fn === fn)
              listeners.splice(i, 1);
            else
              ++i;
        }
      }
      return this;
    };
    EventEmitter.prototype.emit = function emit(evt) {
      var listeners = this._listeners[evt];
      if (listeners) {
        var args = [], i = 1;
        for (; i < arguments.length; )
          args.push(arguments[i++]);
        for (i = 0; i < listeners.length; )
          listeners[i].fn.apply(listeners[i++].ctx, args);
      }
      return this;
    };
  }
});

// node_modules/@protobufjs/float/index.js
var require_float = __commonJS({
  "node_modules/@protobufjs/float/index.js"(exports, module) {
    "use strict";
    module.exports = factory(factory);
    function factory(exports2) {
      if (typeof Float32Array !== "undefined") (function() {
        var f32 = new Float32Array([-0]), f8b = new Uint8Array(f32.buffer), le = f8b[3] === 128;
        function writeFloat_f32_cpy(val, buf, pos) {
          f32[0] = val;
          buf[pos] = f8b[0];
          buf[pos + 1] = f8b[1];
          buf[pos + 2] = f8b[2];
          buf[pos + 3] = f8b[3];
        }
        function writeFloat_f32_rev(val, buf, pos) {
          f32[0] = val;
          buf[pos] = f8b[3];
          buf[pos + 1] = f8b[2];
          buf[pos + 2] = f8b[1];
          buf[pos + 3] = f8b[0];
        }
        exports2.writeFloatLE = le ? writeFloat_f32_cpy : writeFloat_f32_rev;
        exports2.writeFloatBE = le ? writeFloat_f32_rev : writeFloat_f32_cpy;
        function readFloat_f32_cpy(buf, pos) {
          f8b[0] = buf[pos];
          f8b[1] = buf[pos + 1];
          f8b[2] = buf[pos + 2];
          f8b[3] = buf[pos + 3];
          return f32[0];
        }
        function readFloat_f32_rev(buf, pos) {
          f8b[3] = buf[pos];
          f8b[2] = buf[pos + 1];
          f8b[1] = buf[pos + 2];
          f8b[0] = buf[pos + 3];
          return f32[0];
        }
        exports2.readFloatLE = le ? readFloat_f32_cpy : readFloat_f32_rev;
        exports2.readFloatBE = le ? readFloat_f32_rev : readFloat_f32_cpy;
      })();
      else (function() {
        function writeFloat_ieee754(writeUint, val, buf, pos) {
          var sign = val < 0 ? 1 : 0;
          if (sign)
            val = -val;
          if (val === 0)
            writeUint(1 / val > 0 ? (
              /* positive */
              0
            ) : (
              /* negative 0 */
              2147483648
            ), buf, pos);
          else if (isNaN(val))
            writeUint(2143289344, buf, pos);
          else if (val > 34028234663852886e22)
            writeUint((sign << 31 | 2139095040) >>> 0, buf, pos);
          else if (val < 11754943508222875e-54)
            writeUint((sign << 31 | Math.round(val / 1401298464324817e-60)) >>> 0, buf, pos);
          else {
            var exponent = Math.floor(Math.log(val) / Math.LN2), mantissa = Math.round(val * Math.pow(2, -exponent) * 8388608) & 8388607;
            writeUint((sign << 31 | exponent + 127 << 23 | mantissa) >>> 0, buf, pos);
          }
        }
        exports2.writeFloatLE = writeFloat_ieee754.bind(null, writeUintLE);
        exports2.writeFloatBE = writeFloat_ieee754.bind(null, writeUintBE);
        function readFloat_ieee754(readUint, buf, pos) {
          var uint = readUint(buf, pos), sign = (uint >> 31) * 2 + 1, exponent = uint >>> 23 & 255, mantissa = uint & 8388607;
          return exponent === 255 ? mantissa ? NaN : sign * Infinity : exponent === 0 ? sign * 1401298464324817e-60 * mantissa : sign * Math.pow(2, exponent - 150) * (mantissa + 8388608);
        }
        exports2.readFloatLE = readFloat_ieee754.bind(null, readUintLE);
        exports2.readFloatBE = readFloat_ieee754.bind(null, readUintBE);
      })();
      if (typeof Float64Array !== "undefined") (function() {
        var f64 = new Float64Array([-0]), f8b = new Uint8Array(f64.buffer), le = f8b[7] === 128;
        function writeDouble_f64_cpy(val, buf, pos) {
          f64[0] = val;
          buf[pos] = f8b[0];
          buf[pos + 1] = f8b[1];
          buf[pos + 2] = f8b[2];
          buf[pos + 3] = f8b[3];
          buf[pos + 4] = f8b[4];
          buf[pos + 5] = f8b[5];
          buf[pos + 6] = f8b[6];
          buf[pos + 7] = f8b[7];
        }
        function writeDouble_f64_rev(val, buf, pos) {
          f64[0] = val;
          buf[pos] = f8b[7];
          buf[pos + 1] = f8b[6];
          buf[pos + 2] = f8b[5];
          buf[pos + 3] = f8b[4];
          buf[pos + 4] = f8b[3];
          buf[pos + 5] = f8b[2];
          buf[pos + 6] = f8b[1];
          buf[pos + 7] = f8b[0];
        }
        exports2.writeDoubleLE = le ? writeDouble_f64_cpy : writeDouble_f64_rev;
        exports2.writeDoubleBE = le ? writeDouble_f64_rev : writeDouble_f64_cpy;
        function readDouble_f64_cpy(buf, pos) {
          f8b[0] = buf[pos];
          f8b[1] = buf[pos + 1];
          f8b[2] = buf[pos + 2];
          f8b[3] = buf[pos + 3];
          f8b[4] = buf[pos + 4];
          f8b[5] = buf[pos + 5];
          f8b[6] = buf[pos + 6];
          f8b[7] = buf[pos + 7];
          return f64[0];
        }
        function readDouble_f64_rev(buf, pos) {
          f8b[7] = buf[pos];
          f8b[6] = buf[pos + 1];
          f8b[5] = buf[pos + 2];
          f8b[4] = buf[pos + 3];
          f8b[3] = buf[pos + 4];
          f8b[2] = buf[pos + 5];
          f8b[1] = buf[pos + 6];
          f8b[0] = buf[pos + 7];
          return f64[0];
        }
        exports2.readDoubleLE = le ? readDouble_f64_cpy : readDouble_f64_rev;
        exports2.readDoubleBE = le ? readDouble_f64_rev : readDouble_f64_cpy;
      })();
      else (function() {
        function writeDouble_ieee754(writeUint, off0, off1, val, buf, pos) {
          var sign = val < 0 ? 1 : 0;
          if (sign)
            val = -val;
          if (val === 0) {
            writeUint(0, buf, pos + off0);
            writeUint(1 / val > 0 ? (
              /* positive */
              0
            ) : (
              /* negative 0 */
              2147483648
            ), buf, pos + off1);
          } else if (isNaN(val)) {
            writeUint(0, buf, pos + off0);
            writeUint(2146959360, buf, pos + off1);
          } else if (val > 17976931348623157e292) {
            writeUint(0, buf, pos + off0);
            writeUint((sign << 31 | 2146435072) >>> 0, buf, pos + off1);
          } else {
            var mantissa;
            if (val < 22250738585072014e-324) {
              mantissa = val / 5e-324;
              writeUint(mantissa >>> 0, buf, pos + off0);
              writeUint((sign << 31 | mantissa / 4294967296) >>> 0, buf, pos + off1);
            } else {
              var exponent = Math.floor(Math.log(val) / Math.LN2);
              if (exponent === 1024)
                exponent = 1023;
              mantissa = val * Math.pow(2, -exponent);
              writeUint(mantissa * 4503599627370496 >>> 0, buf, pos + off0);
              writeUint((sign << 31 | exponent + 1023 << 20 | mantissa * 1048576 & 1048575) >>> 0, buf, pos + off1);
            }
          }
        }
        exports2.writeDoubleLE = writeDouble_ieee754.bind(null, writeUintLE, 0, 4);
        exports2.writeDoubleBE = writeDouble_ieee754.bind(null, writeUintBE, 4, 0);
        function readDouble_ieee754(readUint, off0, off1, buf, pos) {
          var lo = readUint(buf, pos + off0), hi = readUint(buf, pos + off1);
          var sign = (hi >> 31) * 2 + 1, exponent = hi >>> 20 & 2047, mantissa = 4294967296 * (hi & 1048575) + lo;
          return exponent === 2047 ? mantissa ? NaN : sign * Infinity : exponent === 0 ? sign * 5e-324 * mantissa : sign * Math.pow(2, exponent - 1075) * (mantissa + 4503599627370496);
        }
        exports2.readDoubleLE = readDouble_ieee754.bind(null, readUintLE, 0, 4);
        exports2.readDoubleBE = readDouble_ieee754.bind(null, readUintBE, 4, 0);
      })();
      return exports2;
    }
    function writeUintLE(val, buf, pos) {
      buf[pos] = val & 255;
      buf[pos + 1] = val >>> 8 & 255;
      buf[pos + 2] = val >>> 16 & 255;
      buf[pos + 3] = val >>> 24;
    }
    function writeUintBE(val, buf, pos) {
      buf[pos] = val >>> 24;
      buf[pos + 1] = val >>> 16 & 255;
      buf[pos + 2] = val >>> 8 & 255;
      buf[pos + 3] = val & 255;
    }
    function readUintLE(buf, pos) {
      return (buf[pos] | buf[pos + 1] << 8 | buf[pos + 2] << 16 | buf[pos + 3] << 24) >>> 0;
    }
    function readUintBE(buf, pos) {
      return (buf[pos] << 24 | buf[pos + 1] << 16 | buf[pos + 2] << 8 | buf[pos + 3]) >>> 0;
    }
  }
});

// node_modules/@protobufjs/utf8/index.js
var require_utf8 = __commonJS({
  "node_modules/@protobufjs/utf8/index.js"(exports) {
    "use strict";
    var utf8 = exports;
    var replacementCharCode = 65533;
    utf8.length = function utf8_length(string) {
      var len = 0, c = 0;
      for (var i = 0; i < string.length; ++i) {
        c = string.charCodeAt(i);
        if (c < 128)
          len += 1;
        else if (c < 2048)
          len += 2;
        else if ((c & 64512) === 55296 && (string.charCodeAt(i + 1) & 64512) === 56320) {
          ++i;
          len += 4;
        } else
          len += 3;
      }
      return len;
    };
    utf8.read = function utf8_read(buffer, start, end) {
      if (end - start < 1)
        return "";
      var parts = null, chunk = [], i = 0, t, t2, c2, c3;
      while (start < end) {
        t = buffer[start++];
        if (t <= 127) {
          chunk[i++] = t;
        } else if (t >= 192 && t < 224) {
          c2 = (t & 31) << 6 | buffer[start++] & 63;
          chunk[i++] = c2 >= 128 ? c2 : replacementCharCode;
        } else if (t >= 224 && t < 240) {
          c3 = (t & 15) << 12 | (buffer[start++] & 63) << 6 | buffer[start++] & 63;
          chunk[i++] = c3 >= 2048 ? c3 : replacementCharCode;
        } else if (t >= 240) {
          t2 = (t & 7) << 18 | (buffer[start++] & 63) << 12 | (buffer[start++] & 63) << 6 | buffer[start++] & 63;
          if (t2 < 65536 || t2 > 1114111)
            chunk[i++] = replacementCharCode;
          else {
            t2 -= 65536;
            chunk[i++] = 55296 + (t2 >> 10);
            chunk[i++] = 56320 + (t2 & 1023);
          }
        }
        if (i > 8191) {
          (parts || (parts = [])).push(String.fromCharCode.apply(String, chunk.slice(0, i)));
          i = 0;
        }
      }
      if (parts) {
        if (i)
          parts.push(String.fromCharCode.apply(String, chunk.slice(0, i)));
        return parts.join("");
      }
      return String.fromCharCode.apply(String, chunk.slice(0, i));
    };
    utf8.write = function utf8_write(string, buffer, offset) {
      var start = offset, c1, c2;
      for (var i = 0; i < string.length; ++i) {
        c1 = string.charCodeAt(i);
        if (c1 < 128) {
          buffer[offset++] = c1;
        } else if (c1 < 2048) {
          buffer[offset++] = c1 >> 6 | 192;
          buffer[offset++] = c1 & 63 | 128;
        } else if ((c1 & 64512) === 55296 && ((c2 = string.charCodeAt(i + 1)) & 64512) === 56320) {
          c1 = 65536 + ((c1 & 1023) << 10) + (c2 & 1023);
          ++i;
          buffer[offset++] = c1 >> 18 | 240;
          buffer[offset++] = c1 >> 12 & 63 | 128;
          buffer[offset++] = c1 >> 6 & 63 | 128;
          buffer[offset++] = c1 & 63 | 128;
        } else {
          buffer[offset++] = c1 >> 12 | 224;
          buffer[offset++] = c1 >> 6 & 63 | 128;
          buffer[offset++] = c1 & 63 | 128;
        }
      }
      return offset - start;
    };
  }
});

// node_modules/@protobufjs/pool/index.js
var require_pool = __commonJS({
  "node_modules/@protobufjs/pool/index.js"(exports, module) {
    "use strict";
    module.exports = pool;
    function pool(alloc, slice, size) {
      var SIZE = size || 8192;
      var MAX = SIZE >>> 1;
      var slab = null;
      var offset = SIZE;
      return function pool_alloc(size2) {
        if (size2 < 1 || size2 > MAX)
          return alloc(size2);
        if (offset + size2 > SIZE) {
          slab = alloc(SIZE);
          offset = 0;
        }
        var buf = slice.call(slab, offset, offset += size2);
        if (offset & 7)
          offset = (offset | 7) + 1;
        return buf;
      };
    }
  }
});

// node_modules/protobufjs/src/util/longbits.js
var require_longbits = __commonJS({
  "node_modules/protobufjs/src/util/longbits.js"(exports, module) {
    "use strict";
    module.exports = LongBits;
    var util = require_minimal();
    function LongBits(lo, hi) {
      this.lo = lo >>> 0;
      this.hi = hi >>> 0;
    }
    var zero = LongBits.zero = new LongBits(0, 0);
    zero.toNumber = function() {
      return 0;
    };
    zero.zzEncode = zero.zzDecode = function() {
      return this;
    };
    zero.length = function() {
      return 1;
    };
    var zeroHash = LongBits.zeroHash = "\0\0\0\0\0\0\0\0";
    LongBits.fromNumber = function fromNumber(value) {
      if (value === 0)
        return zero;
      var sign = value < 0;
      if (sign)
        value = -value;
      var lo = value >>> 0, hi = (value - lo) / 4294967296 >>> 0;
      if (sign) {
        hi = ~hi >>> 0;
        lo = ~lo >>> 0;
        if (++lo > 4294967295) {
          lo = 0;
          if (++hi > 4294967295)
            hi = 0;
        }
      }
      return new LongBits(lo, hi);
    };
    LongBits.from = function from(value) {
      if (typeof value === "number")
        return LongBits.fromNumber(value);
      if (util.isString(value)) {
        if (util.Long)
          value = util.Long.fromString(value);
        else
          return LongBits.fromNumber(parseInt(value, 10));
      }
      return value.low || value.high ? new LongBits(value.low >>> 0, value.high >>> 0) : zero;
    };
    LongBits.prototype.toNumber = function toNumber(unsigned) {
      if (!unsigned && this.hi >>> 31) {
        var lo = ~this.lo + 1 >>> 0, hi = ~this.hi >>> 0;
        if (!lo)
          hi = hi + 1 >>> 0;
        return -(lo + hi * 4294967296);
      }
      return this.lo + this.hi * 4294967296;
    };
    LongBits.prototype.toLong = function toLong(unsigned) {
      return util.Long ? new util.Long(this.lo | 0, this.hi | 0, Boolean(unsigned)) : { low: this.lo | 0, high: this.hi | 0, unsigned: Boolean(unsigned) };
    };
    var charCodeAt = String.prototype.charCodeAt;
    LongBits.fromHash = function fromHash(hash) {
      if (hash === zeroHash)
        return zero;
      return new LongBits(
        (charCodeAt.call(hash, 0) | charCodeAt.call(hash, 1) << 8 | charCodeAt.call(hash, 2) << 16 | charCodeAt.call(hash, 3) << 24) >>> 0,
        (charCodeAt.call(hash, 4) | charCodeAt.call(hash, 5) << 8 | charCodeAt.call(hash, 6) << 16 | charCodeAt.call(hash, 7) << 24) >>> 0
      );
    };
    LongBits.prototype.toHash = function toHash() {
      return String.fromCharCode(
        this.lo & 255,
        this.lo >>> 8 & 255,
        this.lo >>> 16 & 255,
        this.lo >>> 24,
        this.hi & 255,
        this.hi >>> 8 & 255,
        this.hi >>> 16 & 255,
        this.hi >>> 24
      );
    };
    LongBits.prototype.zzEncode = function zzEncode() {
      var mask = this.hi >> 31;
      this.hi = ((this.hi << 1 | this.lo >>> 31) ^ mask) >>> 0;
      this.lo = (this.lo << 1 ^ mask) >>> 0;
      return this;
    };
    LongBits.prototype.zzDecode = function zzDecode() {
      var mask = -(this.lo & 1);
      this.lo = ((this.lo >>> 1 | this.hi << 31) ^ mask) >>> 0;
      this.hi = (this.hi >>> 1 ^ mask) >>> 0;
      return this;
    };
    LongBits.prototype.length = function length() {
      var part0 = this.lo, part1 = (this.lo >>> 28 | this.hi << 4) >>> 0, part2 = this.hi >>> 24;
      return part2 === 0 ? part1 === 0 ? part0 < 16384 ? part0 < 128 ? 1 : 2 : part0 < 2097152 ? 3 : 4 : part1 < 16384 ? part1 < 128 ? 5 : 6 : part1 < 2097152 ? 7 : 8 : part2 < 128 ? 9 : 10;
    };
  }
});

// node_modules/long/umd/index.js
var require_umd = __commonJS({
  "node_modules/long/umd/index.js"(exports, module) {
    (function(global2, factory) {
      function preferDefault(exports2) {
        return exports2.default || exports2;
      }
      if (typeof define === "function" && define.amd) {
        define([], function() {
          var exports2 = {};
          factory(exports2);
          return preferDefault(exports2);
        });
      } else if (typeof exports === "object") {
        factory(exports);
        if (typeof module === "object") module.exports = preferDefault(exports);
      } else {
        (function() {
          var exports2 = {};
          factory(exports2);
          global2.Long = preferDefault(exports2);
        })();
      }
    })(
      typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : exports,
      function(_exports) {
        "use strict";
        Object.defineProperty(_exports, "__esModule", {
          value: true
        });
        _exports.default = void 0;
        var wasm = null;
        try {
          wasm = new WebAssembly.Instance(
            new WebAssembly.Module(
              new Uint8Array([
                // \0asm
                0,
                97,
                115,
                109,
                // version 1
                1,
                0,
                0,
                0,
                // section "type"
                1,
                13,
                2,
                // 0, () => i32
                96,
                0,
                1,
                127,
                // 1, (i32, i32, i32, i32) => i32
                96,
                4,
                127,
                127,
                127,
                127,
                1,
                127,
                // section "function"
                3,
                7,
                6,
                // 0, type 0
                0,
                // 1, type 1
                1,
                // 2, type 1
                1,
                // 3, type 1
                1,
                // 4, type 1
                1,
                // 5, type 1
                1,
                // section "global"
                6,
                6,
                1,
                // 0, "high", mutable i32
                127,
                1,
                65,
                0,
                11,
                // section "export"
                7,
                50,
                6,
                // 0, "mul"
                3,
                109,
                117,
                108,
                0,
                1,
                // 1, "div_s"
                5,
                100,
                105,
                118,
                95,
                115,
                0,
                2,
                // 2, "div_u"
                5,
                100,
                105,
                118,
                95,
                117,
                0,
                3,
                // 3, "rem_s"
                5,
                114,
                101,
                109,
                95,
                115,
                0,
                4,
                // 4, "rem_u"
                5,
                114,
                101,
                109,
                95,
                117,
                0,
                5,
                // 5, "get_high"
                8,
                103,
                101,
                116,
                95,
                104,
                105,
                103,
                104,
                0,
                0,
                // section "code"
                10,
                191,
                1,
                6,
                // 0, "get_high"
                4,
                0,
                35,
                0,
                11,
                // 1, "mul"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                126,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11,
                // 2, "div_s"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                127,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11,
                // 3, "div_u"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                128,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11,
                // 4, "rem_s"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                129,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11,
                // 5, "rem_u"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                130,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11
              ])
            ),
            {}
          ).exports;
        } catch {
        }
        function Long(low, high, unsigned) {
          this.low = low | 0;
          this.high = high | 0;
          this.unsigned = !!unsigned;
        }
        Long.prototype.__isLong__;
        Object.defineProperty(Long.prototype, "__isLong__", {
          value: true
        });
        function isLong(obj) {
          return (obj && obj["__isLong__"]) === true;
        }
        function ctz32(value) {
          var c = Math.clz32(value & -value);
          return value ? 31 - c : c;
        }
        Long.isLong = isLong;
        var INT_CACHE = {};
        var UINT_CACHE = {};
        function fromInt(value, unsigned) {
          var obj, cachedObj, cache;
          if (unsigned) {
            value >>>= 0;
            if (cache = 0 <= value && value < 256) {
              cachedObj = UINT_CACHE[value];
              if (cachedObj) return cachedObj;
            }
            obj = fromBits(value, 0, true);
            if (cache) UINT_CACHE[value] = obj;
            return obj;
          } else {
            value |= 0;
            if (cache = -128 <= value && value < 128) {
              cachedObj = INT_CACHE[value];
              if (cachedObj) return cachedObj;
            }
            obj = fromBits(value, value < 0 ? -1 : 0, false);
            if (cache) INT_CACHE[value] = obj;
            return obj;
          }
        }
        Long.fromInt = fromInt;
        function fromNumber(value, unsigned) {
          if (isNaN(value)) return unsigned ? UZERO : ZERO;
          if (unsigned) {
            if (value < 0) return UZERO;
            if (value >= TWO_PWR_64_DBL) return MAX_UNSIGNED_VALUE;
          } else {
            if (value <= -TWO_PWR_63_DBL) return MIN_VALUE;
            if (value + 1 >= TWO_PWR_63_DBL) return MAX_VALUE;
          }
          if (value < 0) return fromNumber(-value, unsigned).neg();
          return fromBits(
            value % TWO_PWR_32_DBL | 0,
            value / TWO_PWR_32_DBL | 0,
            unsigned
          );
        }
        Long.fromNumber = fromNumber;
        function fromBits(lowBits, highBits, unsigned) {
          return new Long(lowBits, highBits, unsigned);
        }
        Long.fromBits = fromBits;
        var pow_dbl = Math.pow;
        function fromString(str, unsigned, radix) {
          if (str.length === 0) throw Error("empty string");
          if (typeof unsigned === "number") {
            radix = unsigned;
            unsigned = false;
          } else {
            unsigned = !!unsigned;
          }
          if (str === "NaN" || str === "Infinity" || str === "+Infinity" || str === "-Infinity")
            return unsigned ? UZERO : ZERO;
          radix = radix || 10;
          if (radix < 2 || 36 < radix) throw RangeError("radix");
          var p;
          if ((p = str.indexOf("-")) > 0) throw Error("interior hyphen");
          else if (p === 0) {
            return fromString(str.substring(1), unsigned, radix).neg();
          }
          var radixToPower = fromNumber(pow_dbl(radix, 8));
          var result = ZERO;
          for (var i = 0; i < str.length; i += 8) {
            var size = Math.min(8, str.length - i), value = parseInt(str.substring(i, i + size), radix);
            if (size < 8) {
              var power = fromNumber(pow_dbl(radix, size));
              result = result.mul(power).add(fromNumber(value));
            } else {
              result = result.mul(radixToPower);
              result = result.add(fromNumber(value));
            }
          }
          result.unsigned = unsigned;
          return result;
        }
        Long.fromString = fromString;
        function fromValue(val, unsigned) {
          if (typeof val === "number") return fromNumber(val, unsigned);
          if (typeof val === "string") return fromString(val, unsigned);
          return fromBits(
            val.low,
            val.high,
            typeof unsigned === "boolean" ? unsigned : val.unsigned
          );
        }
        Long.fromValue = fromValue;
        var TWO_PWR_16_DBL = 1 << 16;
        var TWO_PWR_24_DBL = 1 << 24;
        var TWO_PWR_32_DBL = TWO_PWR_16_DBL * TWO_PWR_16_DBL;
        var TWO_PWR_64_DBL = TWO_PWR_32_DBL * TWO_PWR_32_DBL;
        var TWO_PWR_63_DBL = TWO_PWR_64_DBL / 2;
        var TWO_PWR_24 = fromInt(TWO_PWR_24_DBL);
        var ZERO = fromInt(0);
        Long.ZERO = ZERO;
        var UZERO = fromInt(0, true);
        Long.UZERO = UZERO;
        var ONE = fromInt(1);
        Long.ONE = ONE;
        var UONE = fromInt(1, true);
        Long.UONE = UONE;
        var NEG_ONE = fromInt(-1);
        Long.NEG_ONE = NEG_ONE;
        var MAX_VALUE = fromBits(4294967295 | 0, 2147483647 | 0, false);
        Long.MAX_VALUE = MAX_VALUE;
        var MAX_UNSIGNED_VALUE = fromBits(4294967295 | 0, 4294967295 | 0, true);
        Long.MAX_UNSIGNED_VALUE = MAX_UNSIGNED_VALUE;
        var MIN_VALUE = fromBits(0, 2147483648 | 0, false);
        Long.MIN_VALUE = MIN_VALUE;
        var LongPrototype = Long.prototype;
        LongPrototype.toInt = function toInt() {
          return this.unsigned ? this.low >>> 0 : this.low;
        };
        LongPrototype.toNumber = function toNumber() {
          if (this.unsigned)
            return (this.high >>> 0) * TWO_PWR_32_DBL + (this.low >>> 0);
          return this.high * TWO_PWR_32_DBL + (this.low >>> 0);
        };
        LongPrototype.toString = function toString(radix) {
          radix = radix || 10;
          if (radix < 2 || 36 < radix) throw RangeError("radix");
          if (this.isZero()) return "0";
          if (this.isNegative()) {
            if (this.eq(MIN_VALUE)) {
              var radixLong = fromNumber(radix), div = this.div(radixLong), rem1 = div.mul(radixLong).sub(this);
              return div.toString(radix) + rem1.toInt().toString(radix);
            } else return "-" + this.neg().toString(radix);
          }
          var radixToPower = fromNumber(pow_dbl(radix, 6), this.unsigned), rem = this;
          var result = "";
          while (true) {
            var remDiv = rem.div(radixToPower), intval = rem.sub(remDiv.mul(radixToPower)).toInt() >>> 0, digits = intval.toString(radix);
            rem = remDiv;
            if (rem.isZero()) return digits + result;
            else {
              while (digits.length < 6) digits = "0" + digits;
              result = "" + digits + result;
            }
          }
        };
        LongPrototype.getHighBits = function getHighBits() {
          return this.high;
        };
        LongPrototype.getHighBitsUnsigned = function getHighBitsUnsigned() {
          return this.high >>> 0;
        };
        LongPrototype.getLowBits = function getLowBits() {
          return this.low;
        };
        LongPrototype.getLowBitsUnsigned = function getLowBitsUnsigned() {
          return this.low >>> 0;
        };
        LongPrototype.getNumBitsAbs = function getNumBitsAbs() {
          if (this.isNegative())
            return this.eq(MIN_VALUE) ? 64 : this.neg().getNumBitsAbs();
          var val = this.high != 0 ? this.high : this.low;
          for (var bit = 31; bit > 0; bit--) if ((val & 1 << bit) != 0) break;
          return this.high != 0 ? bit + 33 : bit + 1;
        };
        LongPrototype.isSafeInteger = function isSafeInteger() {
          var top11Bits = this.high >> 21;
          if (!top11Bits) return true;
          if (this.unsigned) return false;
          return top11Bits === -1 && !(this.low === 0 && this.high === -2097152);
        };
        LongPrototype.isZero = function isZero() {
          return this.high === 0 && this.low === 0;
        };
        LongPrototype.eqz = LongPrototype.isZero;
        LongPrototype.isNegative = function isNegative() {
          return !this.unsigned && this.high < 0;
        };
        LongPrototype.isPositive = function isPositive() {
          return this.unsigned || this.high >= 0;
        };
        LongPrototype.isOdd = function isOdd() {
          return (this.low & 1) === 1;
        };
        LongPrototype.isEven = function isEven() {
          return (this.low & 1) === 0;
        };
        LongPrototype.equals = function equals(other) {
          if (!isLong(other)) other = fromValue(other);
          if (this.unsigned !== other.unsigned && this.high >>> 31 === 1 && other.high >>> 31 === 1)
            return false;
          return this.high === other.high && this.low === other.low;
        };
        LongPrototype.eq = LongPrototype.equals;
        LongPrototype.notEquals = function notEquals(other) {
          return !this.eq(
            /* validates */
            other
          );
        };
        LongPrototype.neq = LongPrototype.notEquals;
        LongPrototype.ne = LongPrototype.notEquals;
        LongPrototype.lessThan = function lessThan(other) {
          return this.comp(
            /* validates */
            other
          ) < 0;
        };
        LongPrototype.lt = LongPrototype.lessThan;
        LongPrototype.lessThanOrEqual = function lessThanOrEqual(other) {
          return this.comp(
            /* validates */
            other
          ) <= 0;
        };
        LongPrototype.lte = LongPrototype.lessThanOrEqual;
        LongPrototype.le = LongPrototype.lessThanOrEqual;
        LongPrototype.greaterThan = function greaterThan(other) {
          return this.comp(
            /* validates */
            other
          ) > 0;
        };
        LongPrototype.gt = LongPrototype.greaterThan;
        LongPrototype.greaterThanOrEqual = function greaterThanOrEqual(other) {
          return this.comp(
            /* validates */
            other
          ) >= 0;
        };
        LongPrototype.gte = LongPrototype.greaterThanOrEqual;
        LongPrototype.ge = LongPrototype.greaterThanOrEqual;
        LongPrototype.compare = function compare(other) {
          if (!isLong(other)) other = fromValue(other);
          if (this.eq(other)) return 0;
          var thisNeg = this.isNegative(), otherNeg = other.isNegative();
          if (thisNeg && !otherNeg) return -1;
          if (!thisNeg && otherNeg) return 1;
          if (!this.unsigned) return this.sub(other).isNegative() ? -1 : 1;
          return other.high >>> 0 > this.high >>> 0 || other.high === this.high && other.low >>> 0 > this.low >>> 0 ? -1 : 1;
        };
        LongPrototype.comp = LongPrototype.compare;
        LongPrototype.negate = function negate() {
          if (!this.unsigned && this.eq(MIN_VALUE)) return MIN_VALUE;
          return this.not().add(ONE);
        };
        LongPrototype.neg = LongPrototype.negate;
        LongPrototype.add = function add(addend) {
          if (!isLong(addend)) addend = fromValue(addend);
          var a48 = this.high >>> 16;
          var a32 = this.high & 65535;
          var a16 = this.low >>> 16;
          var a00 = this.low & 65535;
          var b48 = addend.high >>> 16;
          var b32 = addend.high & 65535;
          var b16 = addend.low >>> 16;
          var b00 = addend.low & 65535;
          var c48 = 0, c32 = 0, c16 = 0, c00 = 0;
          c00 += a00 + b00;
          c16 += c00 >>> 16;
          c00 &= 65535;
          c16 += a16 + b16;
          c32 += c16 >>> 16;
          c16 &= 65535;
          c32 += a32 + b32;
          c48 += c32 >>> 16;
          c32 &= 65535;
          c48 += a48 + b48;
          c48 &= 65535;
          return fromBits(c16 << 16 | c00, c48 << 16 | c32, this.unsigned);
        };
        LongPrototype.subtract = function subtract(subtrahend) {
          if (!isLong(subtrahend)) subtrahend = fromValue(subtrahend);
          return this.add(subtrahend.neg());
        };
        LongPrototype.sub = LongPrototype.subtract;
        LongPrototype.multiply = function multiply(multiplier) {
          if (this.isZero()) return this;
          if (!isLong(multiplier)) multiplier = fromValue(multiplier);
          if (wasm) {
            var low = wasm["mul"](
              this.low,
              this.high,
              multiplier.low,
              multiplier.high
            );
            return fromBits(low, wasm["get_high"](), this.unsigned);
          }
          if (multiplier.isZero()) return this.unsigned ? UZERO : ZERO;
          if (this.eq(MIN_VALUE)) return multiplier.isOdd() ? MIN_VALUE : ZERO;
          if (multiplier.eq(MIN_VALUE)) return this.isOdd() ? MIN_VALUE : ZERO;
          if (this.isNegative()) {
            if (multiplier.isNegative()) return this.neg().mul(multiplier.neg());
            else return this.neg().mul(multiplier).neg();
          } else if (multiplier.isNegative())
            return this.mul(multiplier.neg()).neg();
          if (this.lt(TWO_PWR_24) && multiplier.lt(TWO_PWR_24))
            return fromNumber(
              this.toNumber() * multiplier.toNumber(),
              this.unsigned
            );
          var a48 = this.high >>> 16;
          var a32 = this.high & 65535;
          var a16 = this.low >>> 16;
          var a00 = this.low & 65535;
          var b48 = multiplier.high >>> 16;
          var b32 = multiplier.high & 65535;
          var b16 = multiplier.low >>> 16;
          var b00 = multiplier.low & 65535;
          var c48 = 0, c32 = 0, c16 = 0, c00 = 0;
          c00 += a00 * b00;
          c16 += c00 >>> 16;
          c00 &= 65535;
          c16 += a16 * b00;
          c32 += c16 >>> 16;
          c16 &= 65535;
          c16 += a00 * b16;
          c32 += c16 >>> 16;
          c16 &= 65535;
          c32 += a32 * b00;
          c48 += c32 >>> 16;
          c32 &= 65535;
          c32 += a16 * b16;
          c48 += c32 >>> 16;
          c32 &= 65535;
          c32 += a00 * b32;
          c48 += c32 >>> 16;
          c32 &= 65535;
          c48 += a48 * b00 + a32 * b16 + a16 * b32 + a00 * b48;
          c48 &= 65535;
          return fromBits(c16 << 16 | c00, c48 << 16 | c32, this.unsigned);
        };
        LongPrototype.mul = LongPrototype.multiply;
        LongPrototype.divide = function divide(divisor) {
          if (!isLong(divisor)) divisor = fromValue(divisor);
          if (divisor.isZero()) throw Error("division by zero");
          if (wasm) {
            if (!this.unsigned && this.high === -2147483648 && divisor.low === -1 && divisor.high === -1) {
              return this;
            }
            var low = (this.unsigned ? wasm["div_u"] : wasm["div_s"])(
              this.low,
              this.high,
              divisor.low,
              divisor.high
            );
            return fromBits(low, wasm["get_high"](), this.unsigned);
          }
          if (this.isZero()) return this.unsigned ? UZERO : ZERO;
          var approx, rem, res;
          if (!this.unsigned) {
            if (this.eq(MIN_VALUE)) {
              if (divisor.eq(ONE) || divisor.eq(NEG_ONE))
                return MIN_VALUE;
              else if (divisor.eq(MIN_VALUE)) return ONE;
              else {
                var halfThis = this.shr(1);
                approx = halfThis.div(divisor).shl(1);
                if (approx.eq(ZERO)) {
                  return divisor.isNegative() ? ONE : NEG_ONE;
                } else {
                  rem = this.sub(divisor.mul(approx));
                  res = approx.add(rem.div(divisor));
                  return res;
                }
              }
            } else if (divisor.eq(MIN_VALUE)) return this.unsigned ? UZERO : ZERO;
            if (this.isNegative()) {
              if (divisor.isNegative()) return this.neg().div(divisor.neg());
              return this.neg().div(divisor).neg();
            } else if (divisor.isNegative()) return this.div(divisor.neg()).neg();
            res = ZERO;
          } else {
            if (!divisor.unsigned) divisor = divisor.toUnsigned();
            if (divisor.gt(this)) return UZERO;
            if (divisor.gt(this.shru(1)))
              return UONE;
            res = UZERO;
          }
          rem = this;
          while (rem.gte(divisor)) {
            approx = Math.max(1, Math.floor(rem.toNumber() / divisor.toNumber()));
            var log2 = Math.ceil(Math.log(approx) / Math.LN2), delta = log2 <= 48 ? 1 : pow_dbl(2, log2 - 48), approxRes = fromNumber(approx), approxRem = approxRes.mul(divisor);
            while (approxRem.isNegative() || approxRem.gt(rem)) {
              approx -= delta;
              approxRes = fromNumber(approx, this.unsigned);
              approxRem = approxRes.mul(divisor);
            }
            if (approxRes.isZero()) approxRes = ONE;
            res = res.add(approxRes);
            rem = rem.sub(approxRem);
          }
          return res;
        };
        LongPrototype.div = LongPrototype.divide;
        LongPrototype.modulo = function modulo(divisor) {
          if (!isLong(divisor)) divisor = fromValue(divisor);
          if (wasm) {
            var low = (this.unsigned ? wasm["rem_u"] : wasm["rem_s"])(
              this.low,
              this.high,
              divisor.low,
              divisor.high
            );
            return fromBits(low, wasm["get_high"](), this.unsigned);
          }
          return this.sub(this.div(divisor).mul(divisor));
        };
        LongPrototype.mod = LongPrototype.modulo;
        LongPrototype.rem = LongPrototype.modulo;
        LongPrototype.not = function not() {
          return fromBits(~this.low, ~this.high, this.unsigned);
        };
        LongPrototype.countLeadingZeros = function countLeadingZeros() {
          return this.high ? Math.clz32(this.high) : Math.clz32(this.low) + 32;
        };
        LongPrototype.clz = LongPrototype.countLeadingZeros;
        LongPrototype.countTrailingZeros = function countTrailingZeros() {
          return this.low ? ctz32(this.low) : ctz32(this.high) + 32;
        };
        LongPrototype.ctz = LongPrototype.countTrailingZeros;
        LongPrototype.and = function and(other) {
          if (!isLong(other)) other = fromValue(other);
          return fromBits(
            this.low & other.low,
            this.high & other.high,
            this.unsigned
          );
        };
        LongPrototype.or = function or(other) {
          if (!isLong(other)) other = fromValue(other);
          return fromBits(
            this.low | other.low,
            this.high | other.high,
            this.unsigned
          );
        };
        LongPrototype.xor = function xor(other) {
          if (!isLong(other)) other = fromValue(other);
          return fromBits(
            this.low ^ other.low,
            this.high ^ other.high,
            this.unsigned
          );
        };
        LongPrototype.shiftLeft = function shiftLeft(numBits) {
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          else if (numBits < 32)
            return fromBits(
              this.low << numBits,
              this.high << numBits | this.low >>> 32 - numBits,
              this.unsigned
            );
          else return fromBits(0, this.low << numBits - 32, this.unsigned);
        };
        LongPrototype.shl = LongPrototype.shiftLeft;
        LongPrototype.shiftRight = function shiftRight(numBits) {
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          else if (numBits < 32)
            return fromBits(
              this.low >>> numBits | this.high << 32 - numBits,
              this.high >> numBits,
              this.unsigned
            );
          else
            return fromBits(
              this.high >> numBits - 32,
              this.high >= 0 ? 0 : -1,
              this.unsigned
            );
        };
        LongPrototype.shr = LongPrototype.shiftRight;
        LongPrototype.shiftRightUnsigned = function shiftRightUnsigned(numBits) {
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          if (numBits < 32)
            return fromBits(
              this.low >>> numBits | this.high << 32 - numBits,
              this.high >>> numBits,
              this.unsigned
            );
          if (numBits === 32) return fromBits(this.high, 0, this.unsigned);
          return fromBits(this.high >>> numBits - 32, 0, this.unsigned);
        };
        LongPrototype.shru = LongPrototype.shiftRightUnsigned;
        LongPrototype.shr_u = LongPrototype.shiftRightUnsigned;
        LongPrototype.rotateLeft = function rotateLeft(numBits) {
          var b;
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          if (numBits === 32) return fromBits(this.high, this.low, this.unsigned);
          if (numBits < 32) {
            b = 32 - numBits;
            return fromBits(
              this.low << numBits | this.high >>> b,
              this.high << numBits | this.low >>> b,
              this.unsigned
            );
          }
          numBits -= 32;
          b = 32 - numBits;
          return fromBits(
            this.high << numBits | this.low >>> b,
            this.low << numBits | this.high >>> b,
            this.unsigned
          );
        };
        LongPrototype.rotl = LongPrototype.rotateLeft;
        LongPrototype.rotateRight = function rotateRight(numBits) {
          var b;
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          if (numBits === 32) return fromBits(this.high, this.low, this.unsigned);
          if (numBits < 32) {
            b = 32 - numBits;
            return fromBits(
              this.high << b | this.low >>> numBits,
              this.low << b | this.high >>> numBits,
              this.unsigned
            );
          }
          numBits -= 32;
          b = 32 - numBits;
          return fromBits(
            this.low << b | this.high >>> numBits,
            this.high << b | this.low >>> numBits,
            this.unsigned
          );
        };
        LongPrototype.rotr = LongPrototype.rotateRight;
        LongPrototype.toSigned = function toSigned() {
          if (!this.unsigned) return this;
          return fromBits(this.low, this.high, false);
        };
        LongPrototype.toUnsigned = function toUnsigned() {
          if (this.unsigned) return this;
          return fromBits(this.low, this.high, true);
        };
        LongPrototype.toBytes = function toBytes(le) {
          return le ? this.toBytesLE() : this.toBytesBE();
        };
        LongPrototype.toBytesLE = function toBytesLE() {
          var hi = this.high, lo = this.low;
          return [
            lo & 255,
            lo >>> 8 & 255,
            lo >>> 16 & 255,
            lo >>> 24,
            hi & 255,
            hi >>> 8 & 255,
            hi >>> 16 & 255,
            hi >>> 24
          ];
        };
        LongPrototype.toBytesBE = function toBytesBE() {
          var hi = this.high, lo = this.low;
          return [
            hi >>> 24,
            hi >>> 16 & 255,
            hi >>> 8 & 255,
            hi & 255,
            lo >>> 24,
            lo >>> 16 & 255,
            lo >>> 8 & 255,
            lo & 255
          ];
        };
        Long.fromBytes = function fromBytes(bytes, unsigned, le) {
          return le ? Long.fromBytesLE(bytes, unsigned) : Long.fromBytesBE(bytes, unsigned);
        };
        Long.fromBytesLE = function fromBytesLE(bytes, unsigned) {
          return new Long(
            bytes[0] | bytes[1] << 8 | bytes[2] << 16 | bytes[3] << 24,
            bytes[4] | bytes[5] << 8 | bytes[6] << 16 | bytes[7] << 24,
            unsigned
          );
        };
        Long.fromBytesBE = function fromBytesBE(bytes, unsigned) {
          return new Long(
            bytes[4] << 24 | bytes[5] << 16 | bytes[6] << 8 | bytes[7],
            bytes[0] << 24 | bytes[1] << 16 | bytes[2] << 8 | bytes[3],
            unsigned
          );
        };
        if (typeof BigInt === "function") {
          Long.fromBigInt = function fromBigInt(value, unsigned) {
            var lowBits = Number(BigInt.asIntN(32, value));
            var highBits = Number(BigInt.asIntN(32, value >> BigInt(32)));
            return fromBits(lowBits, highBits, unsigned);
          };
          Long.fromValue = function fromValueWithBigInt(value, unsigned) {
            if (typeof value === "bigint") return Long.fromBigInt(value, unsigned);
            return fromValue(value, unsigned);
          };
          LongPrototype.toBigInt = function toBigInt() {
            var lowBigInt = BigInt(this.low >>> 0);
            var highBigInt = BigInt(this.unsigned ? this.high >>> 0 : this.high);
            return highBigInt << BigInt(32) | lowBigInt;
          };
        }
        var _default = _exports.default = Long;
      }
    );
  }
});

// node_modules/protobufjs/src/util/minimal.js
var require_minimal = __commonJS({
  "node_modules/protobufjs/src/util/minimal.js"(exports) {
    "use strict";
    var util = exports;
    util.asPromise = require_aspromise();
    util.base64 = require_base64();
    util.EventEmitter = require_eventemitter();
    util.float = require_float();
    util.utf8 = require_utf8();
    util.pool = require_pool();
    util.LongBits = require_longbits();
    function isUnsafeProperty(key) {
      return key === "__proto__" || key === "prototype" || key === "constructor";
    }
    util.isUnsafeProperty = isUnsafeProperty;
    util.isNode = Boolean(typeof global !== "undefined" && global && global.process && global.process.versions && global.process.versions.node);
    util.global = util.isNode && global || typeof window !== "undefined" && window || typeof self !== "undefined" && self || exports;
    util.emptyArray = Object.freeze ? Object.freeze([]) : (
      /* istanbul ignore next */
      []
    );
    util.emptyObject = Object.freeze ? Object.freeze({}) : (
      /* istanbul ignore next */
      {}
    );
    util.isInteger = Number.isInteger || /* istanbul ignore next */
    function isInteger(value) {
      return typeof value === "number" && isFinite(value) && Math.floor(value) === value;
    };
    util.isString = function isString(value) {
      return typeof value === "string" || value instanceof String;
    };
    util.isObject = function isObject(value) {
      return value && typeof value === "object";
    };
    util.isset = /**
     * Checks if a property on a message is considered to be present.
     * @param {Object} obj Plain object or message instance
     * @param {string} prop Property name
     * @returns {boolean} `true` if considered to be present, otherwise `false`
     */
    util.isSet = function isSet6(obj, prop) {
      var value = obj[prop];
      if (value != null && Object.hasOwnProperty.call(obj, prop))
        return typeof value !== "object" || (Array.isArray(value) ? value.length : Object.keys(value).length) > 0;
      return false;
    };
    util.Buffer = (function() {
      try {
        var Buffer2 = util.global.Buffer;
        return Buffer2.prototype.utf8Write ? Buffer2 : (
          /* istanbul ignore next */
          null
        );
      } catch (e) {
        return null;
      }
    })();
    util._Buffer_from = null;
    util._Buffer_allocUnsafe = null;
    util.newBuffer = function newBuffer(sizeOrArray) {
      return typeof sizeOrArray === "number" ? util.Buffer ? util._Buffer_allocUnsafe(sizeOrArray) : new util.Array(sizeOrArray) : util.Buffer ? util._Buffer_from(sizeOrArray) : typeof Uint8Array === "undefined" ? sizeOrArray : new Uint8Array(sizeOrArray);
    };
    util.Array = typeof Uint8Array !== "undefined" ? Uint8Array : Array;
    util.Long = /* istanbul ignore next */
    util.global.dcodeIO && /* istanbul ignore next */
    util.global.dcodeIO.Long || /* istanbul ignore next */
    util.global.Long || (function() {
      try {
        var Long = require_umd();
        return Long && Long.isLong ? Long : null;
      } catch (e) {
        return null;
      }
    })();
    util.key2Re = /^true|false|0|1$/;
    util.key32Re = /^-?(?:0|[1-9][0-9]*)$/;
    util.key64Re = /^(?:[\\x00-\\xff]{8}|-?(?:0|[1-9][0-9]*))$/;
    util.longToHash = function longToHash(value) {
      return value ? util.LongBits.from(value).toHash() : util.LongBits.zeroHash;
    };
    util.longFromHash = function longFromHash(hash, unsigned) {
      var bits = util.LongBits.fromHash(hash);
      if (util.Long)
        return util.Long.fromBits(bits.lo, bits.hi, unsigned);
      return bits.toNumber(Boolean(unsigned));
    };
    function merge(dst) {
      var ifNotSet = typeof arguments[arguments.length - 1] === "boolean", limit = ifNotSet ? arguments.length - 1 : arguments.length;
      ifNotSet = ifNotSet && arguments[arguments.length - 1];
      for (var a = 1; a < limit; ++a) {
        var src = arguments[a];
        if (!src)
          continue;
        for (var keys = Object.keys(src), i = 0; i < keys.length; ++i)
          if (!isUnsafeProperty(keys[i]) && (dst[keys[i]] === void 0 || !ifNotSet))
            dst[keys[i]] = src[keys[i]];
      }
      return dst;
    }
    util.merge = merge;
    util.nestingLimit = 32;
    util.recursionLimit = 100;
    util.makeProp = function makeProp(obj, key) {
      Object.defineProperty(obj, key, {
        enumerable: true,
        configurable: true,
        writable: true
      });
    };
    util.lcFirst = function lcFirst(str) {
      return str.charAt(0).toLowerCase() + str.substring(1);
    };
    function newError(name) {
      function CustomError(message, properties) {
        if (!(this instanceof CustomError))
          return new CustomError(message, properties);
        Object.defineProperty(this, "message", { get: function() {
          return message;
        } });
        if (Error.captureStackTrace)
          Error.captureStackTrace(this, CustomError);
        else
          Object.defineProperty(this, "stack", { value: new Error().stack || "" });
        if (properties)
          merge(this, properties);
      }
      CustomError.prototype = Object.create(Error.prototype, {
        constructor: {
          value: CustomError,
          writable: true,
          enumerable: false,
          configurable: true
        },
        name: {
          get: function get() {
            return name;
          },
          set: void 0,
          enumerable: false,
          // configurable: false would accurately preserve the behavior of
          // the original, but I'm guessing that was not intentional.
          // For an actual error subclass, this property would
          // be configurable.
          configurable: true
        },
        toString: {
          value: function value() {
            return this.name + ": " + this.message;
          },
          writable: true,
          enumerable: false,
          configurable: true
        }
      });
      return CustomError;
    }
    util.newError = newError;
    util.ProtocolError = newError("ProtocolError");
    util.oneOfGetter = function getOneOf(fieldNames) {
      var fieldMap = {};
      for (var i = 0; i < fieldNames.length; ++i)
        fieldMap[fieldNames[i]] = 1;
      return function() {
        for (var keys = Object.keys(this), i2 = keys.length - 1; i2 > -1; --i2)
          if (fieldMap[keys[i2]] === 1 && this[keys[i2]] !== void 0 && this[keys[i2]] !== null)
            return keys[i2];
      };
    };
    util.oneOfSetter = function setOneOf(fieldNames) {
      return function(name) {
        for (var i = 0; i < fieldNames.length; ++i)
          if (fieldNames[i] !== name)
            delete this[fieldNames[i]];
      };
    };
    util.toJSONOptions = {
      longs: String,
      enums: String,
      bytes: String,
      json: true
    };
    util._configure = function() {
      var Buffer2 = util.Buffer;
      if (!Buffer2) {
        util._Buffer_from = util._Buffer_allocUnsafe = null;
        return;
      }
      util._Buffer_from = Buffer2.from !== Uint8Array.from && Buffer2.from || /* istanbul ignore next */
      function Buffer_from(value, encoding) {
        return new Buffer2(value, encoding);
      };
      util._Buffer_allocUnsafe = Buffer2.allocUnsafe || /* istanbul ignore next */
      function Buffer_allocUnsafe(size) {
        return new Buffer2(size);
      };
    };
  }
});

// node_modules/protobufjs/src/writer.js
var require_writer = __commonJS({
  "node_modules/protobufjs/src/writer.js"(exports, module) {
    "use strict";
    module.exports = Writer6;
    var util = require_minimal();
    var BufferWriter;
    var LongBits = util.LongBits;
    var base64 = util.base64;
    var utf8 = util.utf8;
    function Op(fn, len, val) {
      this.fn = fn;
      this.len = len;
      this.next = void 0;
      this.val = val;
    }
    function noop() {
    }
    function State(writer) {
      this.head = writer.head;
      this.tail = writer.tail;
      this.len = writer.len;
      this.next = writer.states;
    }
    function Writer6() {
      this.len = 0;
      this.head = new Op(noop, 0, 0);
      this.tail = this.head;
      this.states = null;
    }
    var create = function create2() {
      return util.Buffer ? function create_buffer_setup() {
        return (Writer6.create = function create_buffer() {
          return new BufferWriter();
        })();
      } : function create_array() {
        return new Writer6();
      };
    };
    Writer6.create = create();
    Writer6.alloc = function alloc(size) {
      return new util.Array(size);
    };
    if (util.Array !== Array)
      Writer6.alloc = util.pool(Writer6.alloc, util.Array.prototype.subarray);
    Writer6.prototype._push = function push(fn, len, val) {
      this.tail = this.tail.next = new Op(fn, len, val);
      this.len += len;
      return this;
    };
    function writeByte(val, buf, pos) {
      buf[pos] = val & 255;
    }
    function writeVarint32(val, buf, pos) {
      while (val > 127) {
        buf[pos++] = val & 127 | 128;
        val >>>= 7;
      }
      buf[pos] = val;
    }
    function VarintOp(len, val) {
      this.len = len;
      this.next = void 0;
      this.val = val;
    }
    VarintOp.prototype = Object.create(Op.prototype);
    VarintOp.prototype.fn = writeVarint32;
    Writer6.prototype.uint32 = function write_uint32(value) {
      this.len += (this.tail = this.tail.next = new VarintOp(
        (value = value >>> 0) < 128 ? 1 : value < 16384 ? 2 : value < 2097152 ? 3 : value < 268435456 ? 4 : 5,
        value
      )).len;
      return this;
    };
    Writer6.prototype.int32 = function write_int32(value) {
      return (value |= 0) < 0 ? this._push(writeVarint64, 10, LongBits.fromNumber(value)) : this.uint32(value);
    };
    Writer6.prototype.sint32 = function write_sint32(value) {
      return this.uint32((value << 1 ^ value >> 31) >>> 0);
    };
    function writeVarint64(val, buf, pos) {
      var lo = val.lo, hi = val.hi;
      while (hi) {
        buf[pos++] = lo & 127 | 128;
        lo = (lo >>> 7 | hi << 25) >>> 0;
        hi >>>= 7;
      }
      while (lo > 127) {
        buf[pos++] = lo & 127 | 128;
        lo = lo >>> 7;
      }
      buf[pos++] = lo;
    }
    Writer6.prototype.uint64 = function write_uint64(value) {
      var bits = LongBits.from(value);
      return this._push(writeVarint64, bits.length(), bits);
    };
    Writer6.prototype.int64 = Writer6.prototype.uint64;
    Writer6.prototype.sint64 = function write_sint64(value) {
      var bits = LongBits.from(value).zzEncode();
      return this._push(writeVarint64, bits.length(), bits);
    };
    Writer6.prototype.bool = function write_bool(value) {
      return this._push(writeByte, 1, value ? 1 : 0);
    };
    function writeFixed32(val, buf, pos) {
      buf[pos] = val & 255;
      buf[pos + 1] = val >>> 8 & 255;
      buf[pos + 2] = val >>> 16 & 255;
      buf[pos + 3] = val >>> 24;
    }
    Writer6.prototype.fixed32 = function write_fixed32(value) {
      return this._push(writeFixed32, 4, value >>> 0);
    };
    Writer6.prototype.sfixed32 = Writer6.prototype.fixed32;
    Writer6.prototype.fixed64 = function write_fixed64(value) {
      var bits = LongBits.from(value);
      return this._push(writeFixed32, 4, bits.lo)._push(writeFixed32, 4, bits.hi);
    };
    Writer6.prototype.sfixed64 = Writer6.prototype.fixed64;
    Writer6.prototype.float = function write_float(value) {
      return this._push(util.float.writeFloatLE, 4, value);
    };
    Writer6.prototype.double = function write_double(value) {
      return this._push(util.float.writeDoubleLE, 8, value);
    };
    var writeBytes = util.Array.prototype.set ? function writeBytes_set(val, buf, pos) {
      buf.set(val, pos);
    } : function writeBytes_for(val, buf, pos) {
      for (var i = 0; i < val.length; ++i)
        buf[pos + i] = val[i];
    };
    Writer6.prototype.bytes = function write_bytes(value) {
      var len = value.length >>> 0;
      if (!len)
        return this._push(writeByte, 1, 0);
      if (util.isString(value)) {
        var buf = Writer6.alloc(len = base64.length(value));
        base64.decode(value, buf, 0);
        value = buf;
      }
      return this.uint32(len)._push(writeBytes, len, value);
    };
    Writer6.prototype.string = function write_string(value) {
      var len = utf8.length(value);
      return len ? this.uint32(len)._push(utf8.write, len, value) : this._push(writeByte, 1, 0);
    };
    Writer6.prototype.fork = function fork() {
      this.states = new State(this);
      this.head = this.tail = new Op(noop, 0, 0);
      this.len = 0;
      return this;
    };
    Writer6.prototype.reset = function reset() {
      if (this.states) {
        this.head = this.states.head;
        this.tail = this.states.tail;
        this.len = this.states.len;
        this.states = this.states.next;
      } else {
        this.head = this.tail = new Op(noop, 0, 0);
        this.len = 0;
      }
      return this;
    };
    Writer6.prototype.ldelim = function ldelim() {
      var head = this.head, tail = this.tail, len = this.len;
      this.reset().uint32(len);
      if (len) {
        this.tail.next = head.next;
        this.tail = tail;
        this.len += len;
      }
      return this;
    };
    Writer6.prototype.finish = function finish() {
      var head = this.head.next, buf = this.constructor.alloc(this.len), pos = 0;
      while (head) {
        head.fn(head.val, buf, pos);
        pos += head.len;
        head = head.next;
      }
      return buf;
    };
    Writer6._configure = function(BufferWriter_) {
      BufferWriter = BufferWriter_;
      Writer6.create = create();
      BufferWriter._configure();
    };
  }
});

// node_modules/protobufjs/src/writer_buffer.js
var require_writer_buffer = __commonJS({
  "node_modules/protobufjs/src/writer_buffer.js"(exports, module) {
    "use strict";
    module.exports = BufferWriter;
    var Writer6 = require_writer();
    (BufferWriter.prototype = Object.create(Writer6.prototype)).constructor = BufferWriter;
    var util = require_minimal();
    function BufferWriter() {
      Writer6.call(this);
    }
    BufferWriter._configure = function() {
      BufferWriter.alloc = util._Buffer_allocUnsafe;
      BufferWriter.writeBytesBuffer = util.Buffer && util.Buffer.prototype instanceof Uint8Array && util.Buffer.prototype.set.name === "set" ? function writeBytesBuffer_set(val, buf, pos) {
        buf.set(val, pos);
      } : function writeBytesBuffer_copy(val, buf, pos) {
        if (val.copy)
          val.copy(buf, pos, 0, val.length);
        else for (var i = 0; i < val.length; )
          buf[pos++] = val[i++];
      };
    };
    BufferWriter.prototype.bytes = function write_bytes_buffer(value) {
      if (util.isString(value))
        value = util._Buffer_from(value, "base64");
      var len = value.length >>> 0;
      this.uint32(len);
      if (len)
        this._push(BufferWriter.writeBytesBuffer, len, value);
      return this;
    };
    function writeStringBuffer(val, buf, pos) {
      if (val.length < 40)
        util.utf8.write(val, buf, pos);
      else if (buf.utf8Write)
        buf.utf8Write(val, pos);
      else
        buf.write(val, pos);
    }
    BufferWriter.prototype.string = function write_string_buffer(value) {
      var len = util.Buffer.byteLength(value);
      this.uint32(len);
      if (len)
        this._push(writeStringBuffer, len, value);
      return this;
    };
    BufferWriter._configure();
  }
});

// node_modules/protobufjs/src/reader.js
var require_reader = __commonJS({
  "node_modules/protobufjs/src/reader.js"(exports, module) {
    "use strict";
    module.exports = Reader6;
    var util = require_minimal();
    var BufferReader;
    var LongBits = util.LongBits;
    var utf8 = util.utf8;
    function indexOutOfRange(reader, writeLength) {
      return RangeError("index out of range: " + reader.pos + " + " + (writeLength || 1) + " > " + reader.len);
    }
    function Reader6(buffer) {
      this.buf = buffer;
      this.pos = 0;
      this.len = buffer.length;
    }
    var create_array = typeof Uint8Array !== "undefined" ? function create_typed_array(buffer) {
      if (buffer instanceof Uint8Array || Array.isArray(buffer))
        return new Reader6(buffer);
      throw Error("illegal buffer");
    } : function create_array2(buffer) {
      if (Array.isArray(buffer))
        return new Reader6(buffer);
      throw Error("illegal buffer");
    };
    var create = function create2() {
      return util.Buffer ? function create_buffer_setup(buffer) {
        return (Reader6.create = function create_buffer(buffer2) {
          return util.Buffer.isBuffer(buffer2) ? new BufferReader(buffer2) : create_array(buffer2);
        })(buffer);
      } : create_array;
    };
    Reader6.create = create();
    Reader6.prototype._slice = util.Array.prototype.subarray || /* istanbul ignore next */
    util.Array.prototype.slice;
    function readVarint32NearEnd(reader) {
      var value = 0;
      for (var i = 0; i < 4; ++i) {
        if (reader.pos >= reader.len)
          throw indexOutOfRange(reader);
        var b = reader.buf[reader.pos++];
        value = (value | (b & 127) << i * 7) >>> 0;
        if (b < 128)
          return value;
      }
      throw indexOutOfRange(reader);
    }
    Reader6.prototype.uint32 = /* @__PURE__ */ (function read_uint32_setup() {
      var value = 4294967295;
      return function read_uint32() {
        if (this.len - this.pos < 5) {
          if (this.pos >= this.len)
            throw indexOutOfRange(this);
          if (this.buf[this.pos] >= 128)
            return readVarint32NearEnd(this);
        }
        value = (this.buf[this.pos] & 127) >>> 0;
        if (this.buf[this.pos++] < 128) return value;
        value = (value | (this.buf[this.pos] & 127) << 7) >>> 0;
        if (this.buf[this.pos++] < 128) return value;
        value = (value | (this.buf[this.pos] & 127) << 14) >>> 0;
        if (this.buf[this.pos++] < 128) return value;
        value = (value | (this.buf[this.pos] & 127) << 21) >>> 0;
        if (this.buf[this.pos++] < 128) return value;
        value = (value | (this.buf[this.pos] & 15) << 28) >>> 0;
        if (this.buf[this.pos++] < 128) return value;
        if ((this.pos += 5) > this.len) {
          this.pos = this.len;
          throw indexOutOfRange(this, 10);
        }
        return value;
      };
    })();
    Reader6.prototype.int32 = function read_int32() {
      return this.uint32() | 0;
    };
    Reader6.prototype.sint32 = function read_sint32() {
      var value = this.uint32();
      return value >>> 1 ^ -(value & 1) | 0;
    };
    function readLongVarint() {
      var bits = new LongBits(0, 0);
      var i = 0;
      if (this.len - this.pos > 4) {
        for (; i < 4; ++i) {
          bits.lo = (bits.lo | (this.buf[this.pos] & 127) << i * 7) >>> 0;
          if (this.buf[this.pos++] < 128)
            return bits;
        }
        bits.lo = (bits.lo | (this.buf[this.pos] & 127) << 28) >>> 0;
        bits.hi = (bits.hi | (this.buf[this.pos] & 127) >> 4) >>> 0;
        if (this.buf[this.pos++] < 128)
          return bits;
        i = 0;
      } else {
        for (; i < 3; ++i) {
          if (this.pos >= this.len)
            throw indexOutOfRange(this);
          bits.lo = (bits.lo | (this.buf[this.pos] & 127) << i * 7) >>> 0;
          if (this.buf[this.pos++] < 128)
            return bits;
        }
        bits.lo = (bits.lo | (this.buf[this.pos++] & 127) << i * 7) >>> 0;
        return bits;
      }
      if (this.len - this.pos > 4) {
        for (; i < 5; ++i) {
          bits.hi = (bits.hi | (this.buf[this.pos] & 127) << i * 7 + 3) >>> 0;
          if (this.buf[this.pos++] < 128)
            return bits;
        }
      } else {
        for (; i < 5; ++i) {
          if (this.pos >= this.len)
            throw indexOutOfRange(this);
          bits.hi = (bits.hi | (this.buf[this.pos] & 127) << i * 7 + 3) >>> 0;
          if (this.buf[this.pos++] < 128)
            return bits;
        }
      }
      throw Error("invalid varint encoding");
    }
    Reader6.prototype.bool = function read_bool() {
      return this.uint32() !== 0;
    };
    function readFixed32_end(buf, end) {
      return (buf[end - 4] | buf[end - 3] << 8 | buf[end - 2] << 16 | buf[end - 1] << 24) >>> 0;
    }
    Reader6.prototype.fixed32 = function read_fixed32() {
      if (this.pos + 4 > this.len)
        throw indexOutOfRange(this, 4);
      return readFixed32_end(this.buf, this.pos += 4);
    };
    Reader6.prototype.sfixed32 = function read_sfixed32() {
      if (this.pos + 4 > this.len)
        throw indexOutOfRange(this, 4);
      return readFixed32_end(this.buf, this.pos += 4) | 0;
    };
    function readFixed64() {
      if (this.pos + 8 > this.len)
        throw indexOutOfRange(this, 8);
      return new LongBits(readFixed32_end(this.buf, this.pos += 4), readFixed32_end(this.buf, this.pos += 4));
    }
    Reader6.prototype.float = function read_float() {
      if (this.pos + 4 > this.len)
        throw indexOutOfRange(this, 4);
      var value = util.float.readFloatLE(this.buf, this.pos);
      this.pos += 4;
      return value;
    };
    Reader6.prototype.double = function read_double() {
      if (this.pos + 8 > this.len)
        throw indexOutOfRange(this, 4);
      var value = util.float.readDoubleLE(this.buf, this.pos);
      this.pos += 8;
      return value;
    };
    Reader6.prototype.bytes = function read_bytes() {
      var length = this.uint32(), start = this.pos, end = this.pos + length;
      if (end > this.len)
        throw indexOutOfRange(this, length);
      this.pos += length;
      if (Array.isArray(this.buf))
        return this.buf.slice(start, end);
      if (start === end) {
        var nativeBuffer = util.Buffer;
        return nativeBuffer ? nativeBuffer.alloc(0) : new this.buf.constructor(0);
      }
      return this._slice.call(this.buf, start, end);
    };
    Reader6.prototype.string = function read_string() {
      var bytes = this.bytes();
      return utf8.read(bytes, 0, bytes.length);
    };
    Reader6.prototype.skip = function skip(length) {
      if (typeof length === "number") {
        if (this.pos + length > this.len)
          throw indexOutOfRange(this, length);
        this.pos += length;
      } else {
        do {
          if (this.pos >= this.len)
            throw indexOutOfRange(this);
        } while (this.buf[this.pos++] & 128);
      }
      return this;
    };
    Reader6.recursionLimit = util.recursionLimit;
    Reader6.prototype.skipType = function(wireType, depth) {
      if (depth === void 0) depth = 0;
      if (depth > Reader6.recursionLimit)
        throw Error("maximum nesting depth exceeded");
      switch (wireType) {
        case 0:
          this.skip();
          break;
        case 1:
          this.skip(8);
          break;
        case 2:
          this.skip(this.uint32());
          break;
        case 3:
          while ((wireType = this.uint32() & 7) !== 4) {
            this.skipType(wireType, depth + 1);
          }
          break;
        case 5:
          this.skip(4);
          break;
        /* istanbul ignore next */
        default:
          throw Error("invalid wire type " + wireType + " at offset " + this.pos);
      }
      return this;
    };
    Reader6._configure = function(BufferReader_) {
      BufferReader = BufferReader_;
      Reader6.create = create();
      BufferReader._configure();
      var fn = util.Long ? "toLong" : (
        /* istanbul ignore next */
        "toNumber"
      );
      util.merge(Reader6.prototype, {
        int64: function read_int64() {
          return readLongVarint.call(this)[fn](false);
        },
        uint64: function read_uint64() {
          return readLongVarint.call(this)[fn](true);
        },
        sint64: function read_sint64() {
          return readLongVarint.call(this).zzDecode()[fn](false);
        },
        fixed64: function read_fixed64() {
          return readFixed64.call(this)[fn](true);
        },
        sfixed64: function read_sfixed64() {
          return readFixed64.call(this)[fn](false);
        }
      });
    };
  }
});

// node_modules/protobufjs/src/reader_buffer.js
var require_reader_buffer = __commonJS({
  "node_modules/protobufjs/src/reader_buffer.js"(exports, module) {
    "use strict";
    module.exports = BufferReader;
    var Reader6 = require_reader();
    (BufferReader.prototype = Object.create(Reader6.prototype)).constructor = BufferReader;
    var util = require_minimal();
    function BufferReader(buffer) {
      Reader6.call(this, buffer);
    }
    BufferReader._configure = function() {
      if (util.Buffer)
        BufferReader.prototype._slice = util.Buffer.prototype.slice;
    };
    BufferReader.prototype.string = function read_string_buffer() {
      var len = this.uint32();
      return this.buf.utf8Slice ? this.buf.utf8Slice(this.pos, this.pos = Math.min(this.pos + len, this.len)) : this.buf.toString("utf-8", this.pos, this.pos = Math.min(this.pos + len, this.len));
    };
    BufferReader._configure();
  }
});

// node_modules/protobufjs/src/rpc/service.js
var require_service = __commonJS({
  "node_modules/protobufjs/src/rpc/service.js"(exports, module) {
    "use strict";
    module.exports = Service;
    var util = require_minimal();
    (Service.prototype = Object.create(util.EventEmitter.prototype)).constructor = Service;
    function Service(rpcImpl, requestDelimited, responseDelimited) {
      if (typeof rpcImpl !== "function")
        throw TypeError("rpcImpl must be a function");
      util.EventEmitter.call(this);
      this.rpcImpl = rpcImpl;
      this.requestDelimited = Boolean(requestDelimited);
      this.responseDelimited = Boolean(responseDelimited);
    }
    Service.prototype.rpcCall = function rpcCall(method, requestCtor, responseCtor, request, callback) {
      if (!request)
        throw TypeError("request must be specified");
      var self2 = this;
      if (!callback)
        return util.asPromise(rpcCall, self2, method, requestCtor, responseCtor, request);
      if (!self2.rpcImpl) {
        setTimeout(function() {
          callback(Error("already ended"));
        }, 0);
        return void 0;
      }
      try {
        return self2.rpcImpl(
          method,
          requestCtor[self2.requestDelimited ? "encodeDelimited" : "encode"](request).finish(),
          function rpcCallback(err, response) {
            if (err) {
              self2.emit("error", err, method);
              return callback(err);
            }
            if (response === null) {
              self2.end(
                /* endedByRPC */
                true
              );
              return void 0;
            }
            if (!(response instanceof responseCtor)) {
              try {
                response = responseCtor[self2.responseDelimited ? "decodeDelimited" : "decode"](response);
              } catch (err2) {
                self2.emit("error", err2, method);
                return callback(err2);
              }
            }
            self2.emit("data", response, method);
            return callback(null, response);
          }
        );
      } catch (err) {
        self2.emit("error", err, method);
        setTimeout(function() {
          callback(err);
        }, 0);
        return void 0;
      }
    };
    Service.prototype.end = function end(endedByRPC) {
      if (this.rpcImpl) {
        if (!endedByRPC)
          this.rpcImpl(null, null, null);
        this.rpcImpl = null;
        this.emit("end").off();
      }
      return this;
    };
  }
});

// node_modules/protobufjs/src/rpc.js
var require_rpc = __commonJS({
  "node_modules/protobufjs/src/rpc.js"(exports) {
    "use strict";
    var rpc = exports;
    rpc.Service = require_service();
  }
});

// node_modules/protobufjs/src/roots.js
var require_roots = __commonJS({
  "node_modules/protobufjs/src/roots.js"(exports, module) {
    "use strict";
    module.exports = /* @__PURE__ */ Object.create(null);
  }
});

// node_modules/protobufjs/src/index-minimal.js
var require_index_minimal = __commonJS({
  "node_modules/protobufjs/src/index-minimal.js"(exports) {
    "use strict";
    var protobuf = exports;
    protobuf.build = "minimal";
    protobuf.Writer = require_writer();
    protobuf.BufferWriter = require_writer_buffer();
    protobuf.Reader = require_reader();
    protobuf.BufferReader = require_reader_buffer();
    protobuf.util = require_minimal();
    protobuf.rpc = require_rpc();
    protobuf.roots = require_roots();
    protobuf.configure = configure;
    function configure() {
      protobuf.util._configure();
      protobuf.Writer._configure(protobuf.BufferWriter);
      protobuf.Reader._configure(protobuf.BufferReader);
    }
    configure();
  }
});

// node_modules/protobufjs/minimal.js
var require_minimal2 = __commonJS({
  "node_modules/protobufjs/minimal.js"(exports, module) {
    "use strict";
    module.exports = require_index_minimal();
  }
});

// node_modules/@zmkfirmware/zmk-studio-ts-client/lib/studio.js
var _m05 = __toESM(require_minimal2(), 1);

// node_modules/@zmkfirmware/zmk-studio-ts-client/lib/behaviors.js
var _m0 = __toESM(require_minimal2(), 1);
function createBaseRequest() {
  return { listAllBehaviors: void 0, getBehaviorDetails: void 0 };
}
var Request = {
  encode(message, writer = _m0.Writer.create()) {
    if (message.listAllBehaviors !== void 0) {
      writer.uint32(8).bool(message.listAllBehaviors);
    }
    if (message.getBehaviorDetails !== void 0) {
      GetBehaviorDetailsRequest.encode(message.getBehaviorDetails, writer.uint32(18).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRequest();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.listAllBehaviors = reader.bool();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.getBehaviorDetails = GetBehaviorDetailsRequest.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      listAllBehaviors: isSet(object.listAllBehaviors) ? globalThis.Boolean(object.listAllBehaviors) : void 0,
      getBehaviorDetails: isSet(object.getBehaviorDetails) ? GetBehaviorDetailsRequest.fromJSON(object.getBehaviorDetails) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.listAllBehaviors !== void 0) {
      obj.listAllBehaviors = message.listAllBehaviors;
    }
    if (message.getBehaviorDetails !== void 0) {
      obj.getBehaviorDetails = GetBehaviorDetailsRequest.toJSON(message.getBehaviorDetails);
    }
    return obj;
  },
  create(base) {
    return Request.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRequest();
    message.listAllBehaviors = object.listAllBehaviors ?? void 0;
    message.getBehaviorDetails = object.getBehaviorDetails !== void 0 && object.getBehaviorDetails !== null ? GetBehaviorDetailsRequest.fromPartial(object.getBehaviorDetails) : void 0;
    return message;
  }
};
function createBaseGetBehaviorDetailsRequest() {
  return { behaviorId: 0 };
}
var GetBehaviorDetailsRequest = {
  encode(message, writer = _m0.Writer.create()) {
    if (message.behaviorId !== 0) {
      writer.uint32(8).uint32(message.behaviorId);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseGetBehaviorDetailsRequest();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.behaviorId = reader.uint32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return { behaviorId: isSet(object.behaviorId) ? globalThis.Number(object.behaviorId) : 0 };
  },
  toJSON(message) {
    const obj = {};
    if (message.behaviorId !== 0) {
      obj.behaviorId = Math.round(message.behaviorId);
    }
    return obj;
  },
  create(base) {
    return GetBehaviorDetailsRequest.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseGetBehaviorDetailsRequest();
    message.behaviorId = object.behaviorId ?? 0;
    return message;
  }
};
function createBaseResponse() {
  return { listAllBehaviors: void 0, getBehaviorDetails: void 0 };
}
var Response = {
  encode(message, writer = _m0.Writer.create()) {
    if (message.listAllBehaviors !== void 0) {
      ListAllBehaviorsResponse.encode(message.listAllBehaviors, writer.uint32(10).fork()).ldelim();
    }
    if (message.getBehaviorDetails !== void 0) {
      GetBehaviorDetailsResponse.encode(message.getBehaviorDetails, writer.uint32(18).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.listAllBehaviors = ListAllBehaviorsResponse.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.getBehaviorDetails = GetBehaviorDetailsResponse.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      listAllBehaviors: isSet(object.listAllBehaviors) ? ListAllBehaviorsResponse.fromJSON(object.listAllBehaviors) : void 0,
      getBehaviorDetails: isSet(object.getBehaviorDetails) ? GetBehaviorDetailsResponse.fromJSON(object.getBehaviorDetails) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.listAllBehaviors !== void 0) {
      obj.listAllBehaviors = ListAllBehaviorsResponse.toJSON(message.listAllBehaviors);
    }
    if (message.getBehaviorDetails !== void 0) {
      obj.getBehaviorDetails = GetBehaviorDetailsResponse.toJSON(message.getBehaviorDetails);
    }
    return obj;
  },
  create(base) {
    return Response.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseResponse();
    message.listAllBehaviors = object.listAllBehaviors !== void 0 && object.listAllBehaviors !== null ? ListAllBehaviorsResponse.fromPartial(object.listAllBehaviors) : void 0;
    message.getBehaviorDetails = object.getBehaviorDetails !== void 0 && object.getBehaviorDetails !== null ? GetBehaviorDetailsResponse.fromPartial(object.getBehaviorDetails) : void 0;
    return message;
  }
};
function createBaseListAllBehaviorsResponse() {
  return { behaviors: [] };
}
var ListAllBehaviorsResponse = {
  encode(message, writer = _m0.Writer.create()) {
    writer.uint32(10).fork();
    for (const v of message.behaviors) {
      writer.uint32(v);
    }
    writer.ldelim();
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseListAllBehaviorsResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag === 8) {
            message.behaviors.push(reader.uint32());
            continue;
          }
          if (tag === 10) {
            const end2 = reader.uint32() + reader.pos;
            while (reader.pos < end2) {
              message.behaviors.push(reader.uint32());
            }
            continue;
          }
          break;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      behaviors: globalThis.Array.isArray(object?.behaviors) ? object.behaviors.map((e) => globalThis.Number(e)) : []
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.behaviors?.length) {
      obj.behaviors = message.behaviors.map((e) => Math.round(e));
    }
    return obj;
  },
  create(base) {
    return ListAllBehaviorsResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseListAllBehaviorsResponse();
    message.behaviors = object.behaviors?.map((e) => e) || [];
    return message;
  }
};
function createBaseGetBehaviorDetailsResponse() {
  return { id: 0, displayName: "", metadata: [] };
}
var GetBehaviorDetailsResponse = {
  encode(message, writer = _m0.Writer.create()) {
    if (message.id !== 0) {
      writer.uint32(8).uint32(message.id);
    }
    if (message.displayName !== "") {
      writer.uint32(18).string(message.displayName);
    }
    for (const v of message.metadata) {
      BehaviorBindingParametersSet.encode(v, writer.uint32(26).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseGetBehaviorDetailsResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.id = reader.uint32();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.displayName = reader.string();
          continue;
        case 3:
          if (tag !== 26) {
            break;
          }
          message.metadata.push(BehaviorBindingParametersSet.decode(reader, reader.uint32()));
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      id: isSet(object.id) ? globalThis.Number(object.id) : 0,
      displayName: isSet(object.displayName) ? globalThis.String(object.displayName) : "",
      metadata: globalThis.Array.isArray(object?.metadata) ? object.metadata.map((e) => BehaviorBindingParametersSet.fromJSON(e)) : []
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.id !== 0) {
      obj.id = Math.round(message.id);
    }
    if (message.displayName !== "") {
      obj.displayName = message.displayName;
    }
    if (message.metadata?.length) {
      obj.metadata = message.metadata.map((e) => BehaviorBindingParametersSet.toJSON(e));
    }
    return obj;
  },
  create(base) {
    return GetBehaviorDetailsResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseGetBehaviorDetailsResponse();
    message.id = object.id ?? 0;
    message.displayName = object.displayName ?? "";
    message.metadata = object.metadata?.map((e) => BehaviorBindingParametersSet.fromPartial(e)) || [];
    return message;
  }
};
function createBaseBehaviorBindingParametersSet() {
  return { param1: [], param2: [] };
}
var BehaviorBindingParametersSet = {
  encode(message, writer = _m0.Writer.create()) {
    for (const v of message.param1) {
      BehaviorParameterValueDescription.encode(v, writer.uint32(10).fork()).ldelim();
    }
    for (const v of message.param2) {
      BehaviorParameterValueDescription.encode(v, writer.uint32(18).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseBehaviorBindingParametersSet();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.param1.push(BehaviorParameterValueDescription.decode(reader, reader.uint32()));
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.param2.push(BehaviorParameterValueDescription.decode(reader, reader.uint32()));
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      param1: globalThis.Array.isArray(object?.param1) ? object.param1.map((e) => BehaviorParameterValueDescription.fromJSON(e)) : [],
      param2: globalThis.Array.isArray(object?.param2) ? object.param2.map((e) => BehaviorParameterValueDescription.fromJSON(e)) : []
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.param1?.length) {
      obj.param1 = message.param1.map((e) => BehaviorParameterValueDescription.toJSON(e));
    }
    if (message.param2?.length) {
      obj.param2 = message.param2.map((e) => BehaviorParameterValueDescription.toJSON(e));
    }
    return obj;
  },
  create(base) {
    return BehaviorBindingParametersSet.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseBehaviorBindingParametersSet();
    message.param1 = object.param1?.map((e) => BehaviorParameterValueDescription.fromPartial(e)) || [];
    message.param2 = object.param2?.map((e) => BehaviorParameterValueDescription.fromPartial(e)) || [];
    return message;
  }
};
function createBaseBehaviorParameterValueDescriptionRange() {
  return { min: 0, max: 0 };
}
var BehaviorParameterValueDescriptionRange = {
  encode(message, writer = _m0.Writer.create()) {
    if (message.min !== 0) {
      writer.uint32(8).int32(message.min);
    }
    if (message.max !== 0) {
      writer.uint32(16).int32(message.max);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseBehaviorParameterValueDescriptionRange();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.min = reader.int32();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.max = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      min: isSet(object.min) ? globalThis.Number(object.min) : 0,
      max: isSet(object.max) ? globalThis.Number(object.max) : 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.min !== 0) {
      obj.min = Math.round(message.min);
    }
    if (message.max !== 0) {
      obj.max = Math.round(message.max);
    }
    return obj;
  },
  create(base) {
    return BehaviorParameterValueDescriptionRange.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseBehaviorParameterValueDescriptionRange();
    message.min = object.min ?? 0;
    message.max = object.max ?? 0;
    return message;
  }
};
function createBaseBehaviorParameterNil() {
  return {};
}
var BehaviorParameterNil = {
  encode(_, writer = _m0.Writer.create()) {
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseBehaviorParameterNil();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(_) {
    return {};
  },
  toJSON(_) {
    const obj = {};
    return obj;
  },
  create(base) {
    return BehaviorParameterNil.fromPartial(base ?? {});
  },
  fromPartial(_) {
    const message = createBaseBehaviorParameterNil();
    return message;
  }
};
function createBaseBehaviorParameterLayerId() {
  return {};
}
var BehaviorParameterLayerId = {
  encode(_, writer = _m0.Writer.create()) {
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseBehaviorParameterLayerId();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(_) {
    return {};
  },
  toJSON(_) {
    const obj = {};
    return obj;
  },
  create(base) {
    return BehaviorParameterLayerId.fromPartial(base ?? {});
  },
  fromPartial(_) {
    const message = createBaseBehaviorParameterLayerId();
    return message;
  }
};
function createBaseBehaviorParameterHidUsage() {
  return { keyboardMax: 0, consumerMax: 0 };
}
var BehaviorParameterHidUsage = {
  encode(message, writer = _m0.Writer.create()) {
    if (message.keyboardMax !== 0) {
      writer.uint32(8).uint32(message.keyboardMax);
    }
    if (message.consumerMax !== 0) {
      writer.uint32(16).uint32(message.consumerMax);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseBehaviorParameterHidUsage();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.keyboardMax = reader.uint32();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.consumerMax = reader.uint32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      keyboardMax: isSet(object.keyboardMax) ? globalThis.Number(object.keyboardMax) : 0,
      consumerMax: isSet(object.consumerMax) ? globalThis.Number(object.consumerMax) : 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.keyboardMax !== 0) {
      obj.keyboardMax = Math.round(message.keyboardMax);
    }
    if (message.consumerMax !== 0) {
      obj.consumerMax = Math.round(message.consumerMax);
    }
    return obj;
  },
  create(base) {
    return BehaviorParameterHidUsage.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseBehaviorParameterHidUsage();
    message.keyboardMax = object.keyboardMax ?? 0;
    message.consumerMax = object.consumerMax ?? 0;
    return message;
  }
};
function createBaseBehaviorParameterValueDescription() {
  return { name: "", nil: void 0, constant: void 0, range: void 0, hidUsage: void 0, layerId: void 0 };
}
var BehaviorParameterValueDescription = {
  encode(message, writer = _m0.Writer.create()) {
    if (message.name !== "") {
      writer.uint32(10).string(message.name);
    }
    if (message.nil !== void 0) {
      BehaviorParameterNil.encode(message.nil, writer.uint32(18).fork()).ldelim();
    }
    if (message.constant !== void 0) {
      writer.uint32(24).uint32(message.constant);
    }
    if (message.range !== void 0) {
      BehaviorParameterValueDescriptionRange.encode(message.range, writer.uint32(34).fork()).ldelim();
    }
    if (message.hidUsage !== void 0) {
      BehaviorParameterHidUsage.encode(message.hidUsage, writer.uint32(42).fork()).ldelim();
    }
    if (message.layerId !== void 0) {
      BehaviorParameterLayerId.encode(message.layerId, writer.uint32(50).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m0.Reader ? input : _m0.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseBehaviorParameterValueDescription();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.name = reader.string();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.nil = BehaviorParameterNil.decode(reader, reader.uint32());
          continue;
        case 3:
          if (tag !== 24) {
            break;
          }
          message.constant = reader.uint32();
          continue;
        case 4:
          if (tag !== 34) {
            break;
          }
          message.range = BehaviorParameterValueDescriptionRange.decode(reader, reader.uint32());
          continue;
        case 5:
          if (tag !== 42) {
            break;
          }
          message.hidUsage = BehaviorParameterHidUsage.decode(reader, reader.uint32());
          continue;
        case 6:
          if (tag !== 50) {
            break;
          }
          message.layerId = BehaviorParameterLayerId.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      name: isSet(object.name) ? globalThis.String(object.name) : "",
      nil: isSet(object.nil) ? BehaviorParameterNil.fromJSON(object.nil) : void 0,
      constant: isSet(object.constant) ? globalThis.Number(object.constant) : void 0,
      range: isSet(object.range) ? BehaviorParameterValueDescriptionRange.fromJSON(object.range) : void 0,
      hidUsage: isSet(object.hidUsage) ? BehaviorParameterHidUsage.fromJSON(object.hidUsage) : void 0,
      layerId: isSet(object.layerId) ? BehaviorParameterLayerId.fromJSON(object.layerId) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.name !== "") {
      obj.name = message.name;
    }
    if (message.nil !== void 0) {
      obj.nil = BehaviorParameterNil.toJSON(message.nil);
    }
    if (message.constant !== void 0) {
      obj.constant = Math.round(message.constant);
    }
    if (message.range !== void 0) {
      obj.range = BehaviorParameterValueDescriptionRange.toJSON(message.range);
    }
    if (message.hidUsage !== void 0) {
      obj.hidUsage = BehaviorParameterHidUsage.toJSON(message.hidUsage);
    }
    if (message.layerId !== void 0) {
      obj.layerId = BehaviorParameterLayerId.toJSON(message.layerId);
    }
    return obj;
  },
  create(base) {
    return BehaviorParameterValueDescription.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseBehaviorParameterValueDescription();
    message.name = object.name ?? "";
    message.nil = object.nil !== void 0 && object.nil !== null ? BehaviorParameterNil.fromPartial(object.nil) : void 0;
    message.constant = object.constant ?? void 0;
    message.range = object.range !== void 0 && object.range !== null ? BehaviorParameterValueDescriptionRange.fromPartial(object.range) : void 0;
    message.hidUsage = object.hidUsage !== void 0 && object.hidUsage !== null ? BehaviorParameterHidUsage.fromPartial(object.hidUsage) : void 0;
    message.layerId = object.layerId !== void 0 && object.layerId !== null ? BehaviorParameterLayerId.fromPartial(object.layerId) : void 0;
    return message;
  }
};
function isSet(value) {
  return value !== null && value !== void 0;
}

// node_modules/@zmkfirmware/zmk-studio-ts-client/lib/core.js
var _m02 = __toESM(require_minimal2(), 1);
var LockState;
(function(LockState2) {
  LockState2[LockState2["ZMK_STUDIO_CORE_LOCK_STATE_LOCKED"] = 0] = "ZMK_STUDIO_CORE_LOCK_STATE_LOCKED";
  LockState2[LockState2["ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED"] = 1] = "ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED";
  LockState2[LockState2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(LockState || (LockState = {}));
function lockStateFromJSON(object) {
  switch (object) {
    case 0:
    case "ZMK_STUDIO_CORE_LOCK_STATE_LOCKED":
      return LockState.ZMK_STUDIO_CORE_LOCK_STATE_LOCKED;
    case 1:
    case "ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED":
      return LockState.ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED;
    case -1:
    case "UNRECOGNIZED":
    default:
      return LockState.UNRECOGNIZED;
  }
}
function lockStateToJSON(object) {
  switch (object) {
    case LockState.ZMK_STUDIO_CORE_LOCK_STATE_LOCKED:
      return "ZMK_STUDIO_CORE_LOCK_STATE_LOCKED";
    case LockState.ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED:
      return "ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED";
    case LockState.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
function createBaseRequest2() {
  return { getDeviceInfo: void 0, getLockState: void 0, lock: void 0, resetSettings: void 0 };
}
var Request2 = {
  encode(message, writer = _m02.Writer.create()) {
    if (message.getDeviceInfo !== void 0) {
      writer.uint32(8).bool(message.getDeviceInfo);
    }
    if (message.getLockState !== void 0) {
      writer.uint32(16).bool(message.getLockState);
    }
    if (message.lock !== void 0) {
      writer.uint32(24).bool(message.lock);
    }
    if (message.resetSettings !== void 0) {
      writer.uint32(32).bool(message.resetSettings);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m02.Reader ? input : _m02.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRequest2();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.getDeviceInfo = reader.bool();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.getLockState = reader.bool();
          continue;
        case 3:
          if (tag !== 24) {
            break;
          }
          message.lock = reader.bool();
          continue;
        case 4:
          if (tag !== 32) {
            break;
          }
          message.resetSettings = reader.bool();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      getDeviceInfo: isSet2(object.getDeviceInfo) ? globalThis.Boolean(object.getDeviceInfo) : void 0,
      getLockState: isSet2(object.getLockState) ? globalThis.Boolean(object.getLockState) : void 0,
      lock: isSet2(object.lock) ? globalThis.Boolean(object.lock) : void 0,
      resetSettings: isSet2(object.resetSettings) ? globalThis.Boolean(object.resetSettings) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.getDeviceInfo !== void 0) {
      obj.getDeviceInfo = message.getDeviceInfo;
    }
    if (message.getLockState !== void 0) {
      obj.getLockState = message.getLockState;
    }
    if (message.lock !== void 0) {
      obj.lock = message.lock;
    }
    if (message.resetSettings !== void 0) {
      obj.resetSettings = message.resetSettings;
    }
    return obj;
  },
  create(base) {
    return Request2.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRequest2();
    message.getDeviceInfo = object.getDeviceInfo ?? void 0;
    message.getLockState = object.getLockState ?? void 0;
    message.lock = object.lock ?? void 0;
    message.resetSettings = object.resetSettings ?? void 0;
    return message;
  }
};
function createBaseResponse2() {
  return { getDeviceInfo: void 0, getLockState: void 0, resetSettings: void 0 };
}
var Response2 = {
  encode(message, writer = _m02.Writer.create()) {
    if (message.getDeviceInfo !== void 0) {
      GetDeviceInfoResponse.encode(message.getDeviceInfo, writer.uint32(10).fork()).ldelim();
    }
    if (message.getLockState !== void 0) {
      writer.uint32(16).int32(message.getLockState);
    }
    if (message.resetSettings !== void 0) {
      writer.uint32(32).bool(message.resetSettings);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m02.Reader ? input : _m02.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseResponse2();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.getDeviceInfo = GetDeviceInfoResponse.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.getLockState = reader.int32();
          continue;
        case 4:
          if (tag !== 32) {
            break;
          }
          message.resetSettings = reader.bool();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      getDeviceInfo: isSet2(object.getDeviceInfo) ? GetDeviceInfoResponse.fromJSON(object.getDeviceInfo) : void 0,
      getLockState: isSet2(object.getLockState) ? lockStateFromJSON(object.getLockState) : void 0,
      resetSettings: isSet2(object.resetSettings) ? globalThis.Boolean(object.resetSettings) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.getDeviceInfo !== void 0) {
      obj.getDeviceInfo = GetDeviceInfoResponse.toJSON(message.getDeviceInfo);
    }
    if (message.getLockState !== void 0) {
      obj.getLockState = lockStateToJSON(message.getLockState);
    }
    if (message.resetSettings !== void 0) {
      obj.resetSettings = message.resetSettings;
    }
    return obj;
  },
  create(base) {
    return Response2.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseResponse2();
    message.getDeviceInfo = object.getDeviceInfo !== void 0 && object.getDeviceInfo !== null ? GetDeviceInfoResponse.fromPartial(object.getDeviceInfo) : void 0;
    message.getLockState = object.getLockState ?? void 0;
    message.resetSettings = object.resetSettings ?? void 0;
    return message;
  }
};
function createBaseGetDeviceInfoResponse() {
  return { name: "", serialNumber: new Uint8Array(0) };
}
var GetDeviceInfoResponse = {
  encode(message, writer = _m02.Writer.create()) {
    if (message.name !== "") {
      writer.uint32(10).string(message.name);
    }
    if (message.serialNumber.length !== 0) {
      writer.uint32(18).bytes(message.serialNumber);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m02.Reader ? input : _m02.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseGetDeviceInfoResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.name = reader.string();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.serialNumber = reader.bytes();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      name: isSet2(object.name) ? globalThis.String(object.name) : "",
      serialNumber: isSet2(object.serialNumber) ? bytesFromBase64(object.serialNumber) : new Uint8Array(0)
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.name !== "") {
      obj.name = message.name;
    }
    if (message.serialNumber.length !== 0) {
      obj.serialNumber = base64FromBytes(message.serialNumber);
    }
    return obj;
  },
  create(base) {
    return GetDeviceInfoResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseGetDeviceInfoResponse();
    message.name = object.name ?? "";
    message.serialNumber = object.serialNumber ?? new Uint8Array(0);
    return message;
  }
};
function createBaseNotification() {
  return { lockStateChanged: void 0 };
}
var Notification = {
  encode(message, writer = _m02.Writer.create()) {
    if (message.lockStateChanged !== void 0) {
      writer.uint32(8).int32(message.lockStateChanged);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m02.Reader ? input : _m02.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseNotification();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.lockStateChanged = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      lockStateChanged: isSet2(object.lockStateChanged) ? lockStateFromJSON(object.lockStateChanged) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.lockStateChanged !== void 0) {
      obj.lockStateChanged = lockStateToJSON(message.lockStateChanged);
    }
    return obj;
  },
  create(base) {
    return Notification.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseNotification();
    message.lockStateChanged = object.lockStateChanged ?? void 0;
    return message;
  }
};
function bytesFromBase64(b64) {
  const bin = globalThis.atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; ++i) {
    arr[i] = bin.charCodeAt(i);
  }
  return arr;
}
function base64FromBytes(arr) {
  const bin = [];
  arr.forEach((byte) => {
    bin.push(globalThis.String.fromCharCode(byte));
  });
  return globalThis.btoa(bin.join(""));
}
function isSet2(value) {
  return value !== null && value !== void 0;
}

// node_modules/@zmkfirmware/zmk-studio-ts-client/lib/keymap.js
var _m03 = __toESM(require_minimal2(), 1);
var SaveChangesErrorCode;
(function(SaveChangesErrorCode2) {
  SaveChangesErrorCode2[SaveChangesErrorCode2["SAVE_CHANGES_ERR_OK"] = 0] = "SAVE_CHANGES_ERR_OK";
  SaveChangesErrorCode2[SaveChangesErrorCode2["SAVE_CHANGES_ERR_GENERIC"] = 1] = "SAVE_CHANGES_ERR_GENERIC";
  SaveChangesErrorCode2[SaveChangesErrorCode2["SAVE_CHANGES_ERR_NOT_SUPPORTED"] = 2] = "SAVE_CHANGES_ERR_NOT_SUPPORTED";
  SaveChangesErrorCode2[SaveChangesErrorCode2["SAVE_CHANGES_ERR_NO_SPACE"] = 3] = "SAVE_CHANGES_ERR_NO_SPACE";
  SaveChangesErrorCode2[SaveChangesErrorCode2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(SaveChangesErrorCode || (SaveChangesErrorCode = {}));
function saveChangesErrorCodeFromJSON(object) {
  switch (object) {
    case 0:
    case "SAVE_CHANGES_ERR_OK":
      return SaveChangesErrorCode.SAVE_CHANGES_ERR_OK;
    case 1:
    case "SAVE_CHANGES_ERR_GENERIC":
      return SaveChangesErrorCode.SAVE_CHANGES_ERR_GENERIC;
    case 2:
    case "SAVE_CHANGES_ERR_NOT_SUPPORTED":
      return SaveChangesErrorCode.SAVE_CHANGES_ERR_NOT_SUPPORTED;
    case 3:
    case "SAVE_CHANGES_ERR_NO_SPACE":
      return SaveChangesErrorCode.SAVE_CHANGES_ERR_NO_SPACE;
    case -1:
    case "UNRECOGNIZED":
    default:
      return SaveChangesErrorCode.UNRECOGNIZED;
  }
}
function saveChangesErrorCodeToJSON(object) {
  switch (object) {
    case SaveChangesErrorCode.SAVE_CHANGES_ERR_OK:
      return "SAVE_CHANGES_ERR_OK";
    case SaveChangesErrorCode.SAVE_CHANGES_ERR_GENERIC:
      return "SAVE_CHANGES_ERR_GENERIC";
    case SaveChangesErrorCode.SAVE_CHANGES_ERR_NOT_SUPPORTED:
      return "SAVE_CHANGES_ERR_NOT_SUPPORTED";
    case SaveChangesErrorCode.SAVE_CHANGES_ERR_NO_SPACE:
      return "SAVE_CHANGES_ERR_NO_SPACE";
    case SaveChangesErrorCode.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
var SetLayerBindingResponse;
(function(SetLayerBindingResponse2) {
  SetLayerBindingResponse2[SetLayerBindingResponse2["SET_LAYER_BINDING_RESP_OK"] = 0] = "SET_LAYER_BINDING_RESP_OK";
  SetLayerBindingResponse2[SetLayerBindingResponse2["SET_LAYER_BINDING_RESP_INVALID_LOCATION"] = 1] = "SET_LAYER_BINDING_RESP_INVALID_LOCATION";
  SetLayerBindingResponse2[SetLayerBindingResponse2["SET_LAYER_BINDING_RESP_INVALID_BEHAVIOR"] = 2] = "SET_LAYER_BINDING_RESP_INVALID_BEHAVIOR";
  SetLayerBindingResponse2[SetLayerBindingResponse2["SET_LAYER_BINDING_RESP_INVALID_PARAMETERS"] = 3] = "SET_LAYER_BINDING_RESP_INVALID_PARAMETERS";
  SetLayerBindingResponse2[SetLayerBindingResponse2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(SetLayerBindingResponse || (SetLayerBindingResponse = {}));
function setLayerBindingResponseFromJSON(object) {
  switch (object) {
    case 0:
    case "SET_LAYER_BINDING_RESP_OK":
      return SetLayerBindingResponse.SET_LAYER_BINDING_RESP_OK;
    case 1:
    case "SET_LAYER_BINDING_RESP_INVALID_LOCATION":
      return SetLayerBindingResponse.SET_LAYER_BINDING_RESP_INVALID_LOCATION;
    case 2:
    case "SET_LAYER_BINDING_RESP_INVALID_BEHAVIOR":
      return SetLayerBindingResponse.SET_LAYER_BINDING_RESP_INVALID_BEHAVIOR;
    case 3:
    case "SET_LAYER_BINDING_RESP_INVALID_PARAMETERS":
      return SetLayerBindingResponse.SET_LAYER_BINDING_RESP_INVALID_PARAMETERS;
    case -1:
    case "UNRECOGNIZED":
    default:
      return SetLayerBindingResponse.UNRECOGNIZED;
  }
}
function setLayerBindingResponseToJSON(object) {
  switch (object) {
    case SetLayerBindingResponse.SET_LAYER_BINDING_RESP_OK:
      return "SET_LAYER_BINDING_RESP_OK";
    case SetLayerBindingResponse.SET_LAYER_BINDING_RESP_INVALID_LOCATION:
      return "SET_LAYER_BINDING_RESP_INVALID_LOCATION";
    case SetLayerBindingResponse.SET_LAYER_BINDING_RESP_INVALID_BEHAVIOR:
      return "SET_LAYER_BINDING_RESP_INVALID_BEHAVIOR";
    case SetLayerBindingResponse.SET_LAYER_BINDING_RESP_INVALID_PARAMETERS:
      return "SET_LAYER_BINDING_RESP_INVALID_PARAMETERS";
    case SetLayerBindingResponse.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
var MoveLayerErrorCode;
(function(MoveLayerErrorCode2) {
  MoveLayerErrorCode2[MoveLayerErrorCode2["MOVE_LAYER_ERR_OK"] = 0] = "MOVE_LAYER_ERR_OK";
  MoveLayerErrorCode2[MoveLayerErrorCode2["MOVE_LAYER_ERR_GENERIC"] = 1] = "MOVE_LAYER_ERR_GENERIC";
  MoveLayerErrorCode2[MoveLayerErrorCode2["MOVE_LAYER_ERR_INVALID_LAYER"] = 2] = "MOVE_LAYER_ERR_INVALID_LAYER";
  MoveLayerErrorCode2[MoveLayerErrorCode2["MOVE_LAYER_ERR_INVALID_DESTINATION"] = 3] = "MOVE_LAYER_ERR_INVALID_DESTINATION";
  MoveLayerErrorCode2[MoveLayerErrorCode2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(MoveLayerErrorCode || (MoveLayerErrorCode = {}));
function moveLayerErrorCodeFromJSON(object) {
  switch (object) {
    case 0:
    case "MOVE_LAYER_ERR_OK":
      return MoveLayerErrorCode.MOVE_LAYER_ERR_OK;
    case 1:
    case "MOVE_LAYER_ERR_GENERIC":
      return MoveLayerErrorCode.MOVE_LAYER_ERR_GENERIC;
    case 2:
    case "MOVE_LAYER_ERR_INVALID_LAYER":
      return MoveLayerErrorCode.MOVE_LAYER_ERR_INVALID_LAYER;
    case 3:
    case "MOVE_LAYER_ERR_INVALID_DESTINATION":
      return MoveLayerErrorCode.MOVE_LAYER_ERR_INVALID_DESTINATION;
    case -1:
    case "UNRECOGNIZED":
    default:
      return MoveLayerErrorCode.UNRECOGNIZED;
  }
}
function moveLayerErrorCodeToJSON(object) {
  switch (object) {
    case MoveLayerErrorCode.MOVE_LAYER_ERR_OK:
      return "MOVE_LAYER_ERR_OK";
    case MoveLayerErrorCode.MOVE_LAYER_ERR_GENERIC:
      return "MOVE_LAYER_ERR_GENERIC";
    case MoveLayerErrorCode.MOVE_LAYER_ERR_INVALID_LAYER:
      return "MOVE_LAYER_ERR_INVALID_LAYER";
    case MoveLayerErrorCode.MOVE_LAYER_ERR_INVALID_DESTINATION:
      return "MOVE_LAYER_ERR_INVALID_DESTINATION";
    case MoveLayerErrorCode.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
var AddLayerErrorCode;
(function(AddLayerErrorCode2) {
  AddLayerErrorCode2[AddLayerErrorCode2["ADD_LAYER_ERR_OK"] = 0] = "ADD_LAYER_ERR_OK";
  AddLayerErrorCode2[AddLayerErrorCode2["ADD_LAYER_ERR_GENERIC"] = 1] = "ADD_LAYER_ERR_GENERIC";
  AddLayerErrorCode2[AddLayerErrorCode2["ADD_LAYER_ERR_NO_SPACE"] = 2] = "ADD_LAYER_ERR_NO_SPACE";
  AddLayerErrorCode2[AddLayerErrorCode2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(AddLayerErrorCode || (AddLayerErrorCode = {}));
function addLayerErrorCodeFromJSON(object) {
  switch (object) {
    case 0:
    case "ADD_LAYER_ERR_OK":
      return AddLayerErrorCode.ADD_LAYER_ERR_OK;
    case 1:
    case "ADD_LAYER_ERR_GENERIC":
      return AddLayerErrorCode.ADD_LAYER_ERR_GENERIC;
    case 2:
    case "ADD_LAYER_ERR_NO_SPACE":
      return AddLayerErrorCode.ADD_LAYER_ERR_NO_SPACE;
    case -1:
    case "UNRECOGNIZED":
    default:
      return AddLayerErrorCode.UNRECOGNIZED;
  }
}
function addLayerErrorCodeToJSON(object) {
  switch (object) {
    case AddLayerErrorCode.ADD_LAYER_ERR_OK:
      return "ADD_LAYER_ERR_OK";
    case AddLayerErrorCode.ADD_LAYER_ERR_GENERIC:
      return "ADD_LAYER_ERR_GENERIC";
    case AddLayerErrorCode.ADD_LAYER_ERR_NO_SPACE:
      return "ADD_LAYER_ERR_NO_SPACE";
    case AddLayerErrorCode.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
var RemoveLayerErrorCode;
(function(RemoveLayerErrorCode2) {
  RemoveLayerErrorCode2[RemoveLayerErrorCode2["REMOVE_LAYER_ERR_OK"] = 0] = "REMOVE_LAYER_ERR_OK";
  RemoveLayerErrorCode2[RemoveLayerErrorCode2["REMOVE_LAYER_ERR_GENERIC"] = 1] = "REMOVE_LAYER_ERR_GENERIC";
  RemoveLayerErrorCode2[RemoveLayerErrorCode2["REMOVE_LAYER_ERR_INVALID_INDEX"] = 2] = "REMOVE_LAYER_ERR_INVALID_INDEX";
  RemoveLayerErrorCode2[RemoveLayerErrorCode2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(RemoveLayerErrorCode || (RemoveLayerErrorCode = {}));
function removeLayerErrorCodeFromJSON(object) {
  switch (object) {
    case 0:
    case "REMOVE_LAYER_ERR_OK":
      return RemoveLayerErrorCode.REMOVE_LAYER_ERR_OK;
    case 1:
    case "REMOVE_LAYER_ERR_GENERIC":
      return RemoveLayerErrorCode.REMOVE_LAYER_ERR_GENERIC;
    case 2:
    case "REMOVE_LAYER_ERR_INVALID_INDEX":
      return RemoveLayerErrorCode.REMOVE_LAYER_ERR_INVALID_INDEX;
    case -1:
    case "UNRECOGNIZED":
    default:
      return RemoveLayerErrorCode.UNRECOGNIZED;
  }
}
function removeLayerErrorCodeToJSON(object) {
  switch (object) {
    case RemoveLayerErrorCode.REMOVE_LAYER_ERR_OK:
      return "REMOVE_LAYER_ERR_OK";
    case RemoveLayerErrorCode.REMOVE_LAYER_ERR_GENERIC:
      return "REMOVE_LAYER_ERR_GENERIC";
    case RemoveLayerErrorCode.REMOVE_LAYER_ERR_INVALID_INDEX:
      return "REMOVE_LAYER_ERR_INVALID_INDEX";
    case RemoveLayerErrorCode.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
var RestoreLayerErrorCode;
(function(RestoreLayerErrorCode2) {
  RestoreLayerErrorCode2[RestoreLayerErrorCode2["RESTORE_LAYER_ERR_OK"] = 0] = "RESTORE_LAYER_ERR_OK";
  RestoreLayerErrorCode2[RestoreLayerErrorCode2["RESTORE_LAYER_ERR_GENERIC"] = 1] = "RESTORE_LAYER_ERR_GENERIC";
  RestoreLayerErrorCode2[RestoreLayerErrorCode2["RESTORE_LAYER_ERR_INVALID_ID"] = 2] = "RESTORE_LAYER_ERR_INVALID_ID";
  RestoreLayerErrorCode2[RestoreLayerErrorCode2["RESTORE_LAYER_ERR_INVALID_INDEX"] = 3] = "RESTORE_LAYER_ERR_INVALID_INDEX";
  RestoreLayerErrorCode2[RestoreLayerErrorCode2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(RestoreLayerErrorCode || (RestoreLayerErrorCode = {}));
function restoreLayerErrorCodeFromJSON(object) {
  switch (object) {
    case 0:
    case "RESTORE_LAYER_ERR_OK":
      return RestoreLayerErrorCode.RESTORE_LAYER_ERR_OK;
    case 1:
    case "RESTORE_LAYER_ERR_GENERIC":
      return RestoreLayerErrorCode.RESTORE_LAYER_ERR_GENERIC;
    case 2:
    case "RESTORE_LAYER_ERR_INVALID_ID":
      return RestoreLayerErrorCode.RESTORE_LAYER_ERR_INVALID_ID;
    case 3:
    case "RESTORE_LAYER_ERR_INVALID_INDEX":
      return RestoreLayerErrorCode.RESTORE_LAYER_ERR_INVALID_INDEX;
    case -1:
    case "UNRECOGNIZED":
    default:
      return RestoreLayerErrorCode.UNRECOGNIZED;
  }
}
function restoreLayerErrorCodeToJSON(object) {
  switch (object) {
    case RestoreLayerErrorCode.RESTORE_LAYER_ERR_OK:
      return "RESTORE_LAYER_ERR_OK";
    case RestoreLayerErrorCode.RESTORE_LAYER_ERR_GENERIC:
      return "RESTORE_LAYER_ERR_GENERIC";
    case RestoreLayerErrorCode.RESTORE_LAYER_ERR_INVALID_ID:
      return "RESTORE_LAYER_ERR_INVALID_ID";
    case RestoreLayerErrorCode.RESTORE_LAYER_ERR_INVALID_INDEX:
      return "RESTORE_LAYER_ERR_INVALID_INDEX";
    case RestoreLayerErrorCode.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
var SetLayerPropsResponse;
(function(SetLayerPropsResponse2) {
  SetLayerPropsResponse2[SetLayerPropsResponse2["SET_LAYER_PROPS_RESP_OK"] = 0] = "SET_LAYER_PROPS_RESP_OK";
  SetLayerPropsResponse2[SetLayerPropsResponse2["SET_LAYER_PROPS_RESP_ERR_GENERIC"] = 1] = "SET_LAYER_PROPS_RESP_ERR_GENERIC";
  SetLayerPropsResponse2[SetLayerPropsResponse2["SET_LAYER_PROPS_RESP_ERR_INVALID_ID"] = 2] = "SET_LAYER_PROPS_RESP_ERR_INVALID_ID";
  SetLayerPropsResponse2[SetLayerPropsResponse2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(SetLayerPropsResponse || (SetLayerPropsResponse = {}));
function setLayerPropsResponseFromJSON(object) {
  switch (object) {
    case 0:
    case "SET_LAYER_PROPS_RESP_OK":
      return SetLayerPropsResponse.SET_LAYER_PROPS_RESP_OK;
    case 1:
    case "SET_LAYER_PROPS_RESP_ERR_GENERIC":
      return SetLayerPropsResponse.SET_LAYER_PROPS_RESP_ERR_GENERIC;
    case 2:
    case "SET_LAYER_PROPS_RESP_ERR_INVALID_ID":
      return SetLayerPropsResponse.SET_LAYER_PROPS_RESP_ERR_INVALID_ID;
    case -1:
    case "UNRECOGNIZED":
    default:
      return SetLayerPropsResponse.UNRECOGNIZED;
  }
}
function setLayerPropsResponseToJSON(object) {
  switch (object) {
    case SetLayerPropsResponse.SET_LAYER_PROPS_RESP_OK:
      return "SET_LAYER_PROPS_RESP_OK";
    case SetLayerPropsResponse.SET_LAYER_PROPS_RESP_ERR_GENERIC:
      return "SET_LAYER_PROPS_RESP_ERR_GENERIC";
    case SetLayerPropsResponse.SET_LAYER_PROPS_RESP_ERR_INVALID_ID:
      return "SET_LAYER_PROPS_RESP_ERR_INVALID_ID";
    case SetLayerPropsResponse.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
var SetActivePhysicalLayoutErrorCode;
(function(SetActivePhysicalLayoutErrorCode2) {
  SetActivePhysicalLayoutErrorCode2[SetActivePhysicalLayoutErrorCode2["SET_ACTIVE_PHYSICAL_LAYOUT_ERR_OK"] = 0] = "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_OK";
  SetActivePhysicalLayoutErrorCode2[SetActivePhysicalLayoutErrorCode2["SET_ACTIVE_PHYSICAL_LAYOUT_ERR_GENERIC"] = 1] = "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_GENERIC";
  SetActivePhysicalLayoutErrorCode2[SetActivePhysicalLayoutErrorCode2["SET_ACTIVE_PHYSICAL_LAYOUT_ERR_INVALID_LAYOUT_INDEX"] = 2] = "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_INVALID_LAYOUT_INDEX";
  SetActivePhysicalLayoutErrorCode2[SetActivePhysicalLayoutErrorCode2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(SetActivePhysicalLayoutErrorCode || (SetActivePhysicalLayoutErrorCode = {}));
function setActivePhysicalLayoutErrorCodeFromJSON(object) {
  switch (object) {
    case 0:
    case "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_OK":
      return SetActivePhysicalLayoutErrorCode.SET_ACTIVE_PHYSICAL_LAYOUT_ERR_OK;
    case 1:
    case "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_GENERIC":
      return SetActivePhysicalLayoutErrorCode.SET_ACTIVE_PHYSICAL_LAYOUT_ERR_GENERIC;
    case 2:
    case "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_INVALID_LAYOUT_INDEX":
      return SetActivePhysicalLayoutErrorCode.SET_ACTIVE_PHYSICAL_LAYOUT_ERR_INVALID_LAYOUT_INDEX;
    case -1:
    case "UNRECOGNIZED":
    default:
      return SetActivePhysicalLayoutErrorCode.UNRECOGNIZED;
  }
}
function setActivePhysicalLayoutErrorCodeToJSON(object) {
  switch (object) {
    case SetActivePhysicalLayoutErrorCode.SET_ACTIVE_PHYSICAL_LAYOUT_ERR_OK:
      return "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_OK";
    case SetActivePhysicalLayoutErrorCode.SET_ACTIVE_PHYSICAL_LAYOUT_ERR_GENERIC:
      return "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_GENERIC";
    case SetActivePhysicalLayoutErrorCode.SET_ACTIVE_PHYSICAL_LAYOUT_ERR_INVALID_LAYOUT_INDEX:
      return "SET_ACTIVE_PHYSICAL_LAYOUT_ERR_INVALID_LAYOUT_INDEX";
    case SetActivePhysicalLayoutErrorCode.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
function createBaseRequest3() {
  return {
    getKeymap: void 0,
    setLayerBinding: void 0,
    checkUnsavedChanges: void 0,
    saveChanges: void 0,
    discardChanges: void 0,
    getPhysicalLayouts: void 0,
    setActivePhysicalLayout: void 0,
    moveLayer: void 0,
    addLayer: void 0,
    removeLayer: void 0,
    restoreLayer: void 0,
    setLayerProps: void 0
  };
}
var Request3 = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.getKeymap !== void 0) {
      writer.uint32(8).bool(message.getKeymap);
    }
    if (message.setLayerBinding !== void 0) {
      SetLayerBindingRequest.encode(message.setLayerBinding, writer.uint32(18).fork()).ldelim();
    }
    if (message.checkUnsavedChanges !== void 0) {
      writer.uint32(24).bool(message.checkUnsavedChanges);
    }
    if (message.saveChanges !== void 0) {
      writer.uint32(32).bool(message.saveChanges);
    }
    if (message.discardChanges !== void 0) {
      writer.uint32(40).bool(message.discardChanges);
    }
    if (message.getPhysicalLayouts !== void 0) {
      writer.uint32(48).bool(message.getPhysicalLayouts);
    }
    if (message.setActivePhysicalLayout !== void 0) {
      writer.uint32(56).uint32(message.setActivePhysicalLayout);
    }
    if (message.moveLayer !== void 0) {
      MoveLayerRequest.encode(message.moveLayer, writer.uint32(66).fork()).ldelim();
    }
    if (message.addLayer !== void 0) {
      AddLayerRequest.encode(message.addLayer, writer.uint32(74).fork()).ldelim();
    }
    if (message.removeLayer !== void 0) {
      RemoveLayerRequest.encode(message.removeLayer, writer.uint32(82).fork()).ldelim();
    }
    if (message.restoreLayer !== void 0) {
      RestoreLayerRequest.encode(message.restoreLayer, writer.uint32(90).fork()).ldelim();
    }
    if (message.setLayerProps !== void 0) {
      SetLayerPropsRequest.encode(message.setLayerProps, writer.uint32(98).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRequest3();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.getKeymap = reader.bool();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.setLayerBinding = SetLayerBindingRequest.decode(reader, reader.uint32());
          continue;
        case 3:
          if (tag !== 24) {
            break;
          }
          message.checkUnsavedChanges = reader.bool();
          continue;
        case 4:
          if (tag !== 32) {
            break;
          }
          message.saveChanges = reader.bool();
          continue;
        case 5:
          if (tag !== 40) {
            break;
          }
          message.discardChanges = reader.bool();
          continue;
        case 6:
          if (tag !== 48) {
            break;
          }
          message.getPhysicalLayouts = reader.bool();
          continue;
        case 7:
          if (tag !== 56) {
            break;
          }
          message.setActivePhysicalLayout = reader.uint32();
          continue;
        case 8:
          if (tag !== 66) {
            break;
          }
          message.moveLayer = MoveLayerRequest.decode(reader, reader.uint32());
          continue;
        case 9:
          if (tag !== 74) {
            break;
          }
          message.addLayer = AddLayerRequest.decode(reader, reader.uint32());
          continue;
        case 10:
          if (tag !== 82) {
            break;
          }
          message.removeLayer = RemoveLayerRequest.decode(reader, reader.uint32());
          continue;
        case 11:
          if (tag !== 90) {
            break;
          }
          message.restoreLayer = RestoreLayerRequest.decode(reader, reader.uint32());
          continue;
        case 12:
          if (tag !== 98) {
            break;
          }
          message.setLayerProps = SetLayerPropsRequest.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      getKeymap: isSet3(object.getKeymap) ? globalThis.Boolean(object.getKeymap) : void 0,
      setLayerBinding: isSet3(object.setLayerBinding) ? SetLayerBindingRequest.fromJSON(object.setLayerBinding) : void 0,
      checkUnsavedChanges: isSet3(object.checkUnsavedChanges) ? globalThis.Boolean(object.checkUnsavedChanges) : void 0,
      saveChanges: isSet3(object.saveChanges) ? globalThis.Boolean(object.saveChanges) : void 0,
      discardChanges: isSet3(object.discardChanges) ? globalThis.Boolean(object.discardChanges) : void 0,
      getPhysicalLayouts: isSet3(object.getPhysicalLayouts) ? globalThis.Boolean(object.getPhysicalLayouts) : void 0,
      setActivePhysicalLayout: isSet3(object.setActivePhysicalLayout) ? globalThis.Number(object.setActivePhysicalLayout) : void 0,
      moveLayer: isSet3(object.moveLayer) ? MoveLayerRequest.fromJSON(object.moveLayer) : void 0,
      addLayer: isSet3(object.addLayer) ? AddLayerRequest.fromJSON(object.addLayer) : void 0,
      removeLayer: isSet3(object.removeLayer) ? RemoveLayerRequest.fromJSON(object.removeLayer) : void 0,
      restoreLayer: isSet3(object.restoreLayer) ? RestoreLayerRequest.fromJSON(object.restoreLayer) : void 0,
      setLayerProps: isSet3(object.setLayerProps) ? SetLayerPropsRequest.fromJSON(object.setLayerProps) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.getKeymap !== void 0) {
      obj.getKeymap = message.getKeymap;
    }
    if (message.setLayerBinding !== void 0) {
      obj.setLayerBinding = SetLayerBindingRequest.toJSON(message.setLayerBinding);
    }
    if (message.checkUnsavedChanges !== void 0) {
      obj.checkUnsavedChanges = message.checkUnsavedChanges;
    }
    if (message.saveChanges !== void 0) {
      obj.saveChanges = message.saveChanges;
    }
    if (message.discardChanges !== void 0) {
      obj.discardChanges = message.discardChanges;
    }
    if (message.getPhysicalLayouts !== void 0) {
      obj.getPhysicalLayouts = message.getPhysicalLayouts;
    }
    if (message.setActivePhysicalLayout !== void 0) {
      obj.setActivePhysicalLayout = Math.round(message.setActivePhysicalLayout);
    }
    if (message.moveLayer !== void 0) {
      obj.moveLayer = MoveLayerRequest.toJSON(message.moveLayer);
    }
    if (message.addLayer !== void 0) {
      obj.addLayer = AddLayerRequest.toJSON(message.addLayer);
    }
    if (message.removeLayer !== void 0) {
      obj.removeLayer = RemoveLayerRequest.toJSON(message.removeLayer);
    }
    if (message.restoreLayer !== void 0) {
      obj.restoreLayer = RestoreLayerRequest.toJSON(message.restoreLayer);
    }
    if (message.setLayerProps !== void 0) {
      obj.setLayerProps = SetLayerPropsRequest.toJSON(message.setLayerProps);
    }
    return obj;
  },
  create(base) {
    return Request3.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRequest3();
    message.getKeymap = object.getKeymap ?? void 0;
    message.setLayerBinding = object.setLayerBinding !== void 0 && object.setLayerBinding !== null ? SetLayerBindingRequest.fromPartial(object.setLayerBinding) : void 0;
    message.checkUnsavedChanges = object.checkUnsavedChanges ?? void 0;
    message.saveChanges = object.saveChanges ?? void 0;
    message.discardChanges = object.discardChanges ?? void 0;
    message.getPhysicalLayouts = object.getPhysicalLayouts ?? void 0;
    message.setActivePhysicalLayout = object.setActivePhysicalLayout ?? void 0;
    message.moveLayer = object.moveLayer !== void 0 && object.moveLayer !== null ? MoveLayerRequest.fromPartial(object.moveLayer) : void 0;
    message.addLayer = object.addLayer !== void 0 && object.addLayer !== null ? AddLayerRequest.fromPartial(object.addLayer) : void 0;
    message.removeLayer = object.removeLayer !== void 0 && object.removeLayer !== null ? RemoveLayerRequest.fromPartial(object.removeLayer) : void 0;
    message.restoreLayer = object.restoreLayer !== void 0 && object.restoreLayer !== null ? RestoreLayerRequest.fromPartial(object.restoreLayer) : void 0;
    message.setLayerProps = object.setLayerProps !== void 0 && object.setLayerProps !== null ? SetLayerPropsRequest.fromPartial(object.setLayerProps) : void 0;
    return message;
  }
};
function createBaseResponse3() {
  return {
    getKeymap: void 0,
    setLayerBinding: void 0,
    checkUnsavedChanges: void 0,
    saveChanges: void 0,
    discardChanges: void 0,
    getPhysicalLayouts: void 0,
    setActivePhysicalLayout: void 0,
    moveLayer: void 0,
    addLayer: void 0,
    removeLayer: void 0,
    restoreLayer: void 0,
    setLayerProps: void 0
  };
}
var Response3 = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.getKeymap !== void 0) {
      Keymap.encode(message.getKeymap, writer.uint32(10).fork()).ldelim();
    }
    if (message.setLayerBinding !== void 0) {
      writer.uint32(16).int32(message.setLayerBinding);
    }
    if (message.checkUnsavedChanges !== void 0) {
      writer.uint32(24).bool(message.checkUnsavedChanges);
    }
    if (message.saveChanges !== void 0) {
      SaveChangesResponse.encode(message.saveChanges, writer.uint32(34).fork()).ldelim();
    }
    if (message.discardChanges !== void 0) {
      writer.uint32(40).bool(message.discardChanges);
    }
    if (message.getPhysicalLayouts !== void 0) {
      PhysicalLayouts.encode(message.getPhysicalLayouts, writer.uint32(50).fork()).ldelim();
    }
    if (message.setActivePhysicalLayout !== void 0) {
      SetActivePhysicalLayoutResponse.encode(message.setActivePhysicalLayout, writer.uint32(58).fork()).ldelim();
    }
    if (message.moveLayer !== void 0) {
      MoveLayerResponse.encode(message.moveLayer, writer.uint32(66).fork()).ldelim();
    }
    if (message.addLayer !== void 0) {
      AddLayerResponse.encode(message.addLayer, writer.uint32(74).fork()).ldelim();
    }
    if (message.removeLayer !== void 0) {
      RemoveLayerResponse.encode(message.removeLayer, writer.uint32(82).fork()).ldelim();
    }
    if (message.restoreLayer !== void 0) {
      RestoreLayerResponse.encode(message.restoreLayer, writer.uint32(90).fork()).ldelim();
    }
    if (message.setLayerProps !== void 0) {
      writer.uint32(96).int32(message.setLayerProps);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseResponse3();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.getKeymap = Keymap.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.setLayerBinding = reader.int32();
          continue;
        case 3:
          if (tag !== 24) {
            break;
          }
          message.checkUnsavedChanges = reader.bool();
          continue;
        case 4:
          if (tag !== 34) {
            break;
          }
          message.saveChanges = SaveChangesResponse.decode(reader, reader.uint32());
          continue;
        case 5:
          if (tag !== 40) {
            break;
          }
          message.discardChanges = reader.bool();
          continue;
        case 6:
          if (tag !== 50) {
            break;
          }
          message.getPhysicalLayouts = PhysicalLayouts.decode(reader, reader.uint32());
          continue;
        case 7:
          if (tag !== 58) {
            break;
          }
          message.setActivePhysicalLayout = SetActivePhysicalLayoutResponse.decode(reader, reader.uint32());
          continue;
        case 8:
          if (tag !== 66) {
            break;
          }
          message.moveLayer = MoveLayerResponse.decode(reader, reader.uint32());
          continue;
        case 9:
          if (tag !== 74) {
            break;
          }
          message.addLayer = AddLayerResponse.decode(reader, reader.uint32());
          continue;
        case 10:
          if (tag !== 82) {
            break;
          }
          message.removeLayer = RemoveLayerResponse.decode(reader, reader.uint32());
          continue;
        case 11:
          if (tag !== 90) {
            break;
          }
          message.restoreLayer = RestoreLayerResponse.decode(reader, reader.uint32());
          continue;
        case 12:
          if (tag !== 96) {
            break;
          }
          message.setLayerProps = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      getKeymap: isSet3(object.getKeymap) ? Keymap.fromJSON(object.getKeymap) : void 0,
      setLayerBinding: isSet3(object.setLayerBinding) ? setLayerBindingResponseFromJSON(object.setLayerBinding) : void 0,
      checkUnsavedChanges: isSet3(object.checkUnsavedChanges) ? globalThis.Boolean(object.checkUnsavedChanges) : void 0,
      saveChanges: isSet3(object.saveChanges) ? SaveChangesResponse.fromJSON(object.saveChanges) : void 0,
      discardChanges: isSet3(object.discardChanges) ? globalThis.Boolean(object.discardChanges) : void 0,
      getPhysicalLayouts: isSet3(object.getPhysicalLayouts) ? PhysicalLayouts.fromJSON(object.getPhysicalLayouts) : void 0,
      setActivePhysicalLayout: isSet3(object.setActivePhysicalLayout) ? SetActivePhysicalLayoutResponse.fromJSON(object.setActivePhysicalLayout) : void 0,
      moveLayer: isSet3(object.moveLayer) ? MoveLayerResponse.fromJSON(object.moveLayer) : void 0,
      addLayer: isSet3(object.addLayer) ? AddLayerResponse.fromJSON(object.addLayer) : void 0,
      removeLayer: isSet3(object.removeLayer) ? RemoveLayerResponse.fromJSON(object.removeLayer) : void 0,
      restoreLayer: isSet3(object.restoreLayer) ? RestoreLayerResponse.fromJSON(object.restoreLayer) : void 0,
      setLayerProps: isSet3(object.setLayerProps) ? setLayerPropsResponseFromJSON(object.setLayerProps) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.getKeymap !== void 0) {
      obj.getKeymap = Keymap.toJSON(message.getKeymap);
    }
    if (message.setLayerBinding !== void 0) {
      obj.setLayerBinding = setLayerBindingResponseToJSON(message.setLayerBinding);
    }
    if (message.checkUnsavedChanges !== void 0) {
      obj.checkUnsavedChanges = message.checkUnsavedChanges;
    }
    if (message.saveChanges !== void 0) {
      obj.saveChanges = SaveChangesResponse.toJSON(message.saveChanges);
    }
    if (message.discardChanges !== void 0) {
      obj.discardChanges = message.discardChanges;
    }
    if (message.getPhysicalLayouts !== void 0) {
      obj.getPhysicalLayouts = PhysicalLayouts.toJSON(message.getPhysicalLayouts);
    }
    if (message.setActivePhysicalLayout !== void 0) {
      obj.setActivePhysicalLayout = SetActivePhysicalLayoutResponse.toJSON(message.setActivePhysicalLayout);
    }
    if (message.moveLayer !== void 0) {
      obj.moveLayer = MoveLayerResponse.toJSON(message.moveLayer);
    }
    if (message.addLayer !== void 0) {
      obj.addLayer = AddLayerResponse.toJSON(message.addLayer);
    }
    if (message.removeLayer !== void 0) {
      obj.removeLayer = RemoveLayerResponse.toJSON(message.removeLayer);
    }
    if (message.restoreLayer !== void 0) {
      obj.restoreLayer = RestoreLayerResponse.toJSON(message.restoreLayer);
    }
    if (message.setLayerProps !== void 0) {
      obj.setLayerProps = setLayerPropsResponseToJSON(message.setLayerProps);
    }
    return obj;
  },
  create(base) {
    return Response3.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseResponse3();
    message.getKeymap = object.getKeymap !== void 0 && object.getKeymap !== null ? Keymap.fromPartial(object.getKeymap) : void 0;
    message.setLayerBinding = object.setLayerBinding ?? void 0;
    message.checkUnsavedChanges = object.checkUnsavedChanges ?? void 0;
    message.saveChanges = object.saveChanges !== void 0 && object.saveChanges !== null ? SaveChangesResponse.fromPartial(object.saveChanges) : void 0;
    message.discardChanges = object.discardChanges ?? void 0;
    message.getPhysicalLayouts = object.getPhysicalLayouts !== void 0 && object.getPhysicalLayouts !== null ? PhysicalLayouts.fromPartial(object.getPhysicalLayouts) : void 0;
    message.setActivePhysicalLayout = object.setActivePhysicalLayout !== void 0 && object.setActivePhysicalLayout !== null ? SetActivePhysicalLayoutResponse.fromPartial(object.setActivePhysicalLayout) : void 0;
    message.moveLayer = object.moveLayer !== void 0 && object.moveLayer !== null ? MoveLayerResponse.fromPartial(object.moveLayer) : void 0;
    message.addLayer = object.addLayer !== void 0 && object.addLayer !== null ? AddLayerResponse.fromPartial(object.addLayer) : void 0;
    message.removeLayer = object.removeLayer !== void 0 && object.removeLayer !== null ? RemoveLayerResponse.fromPartial(object.removeLayer) : void 0;
    message.restoreLayer = object.restoreLayer !== void 0 && object.restoreLayer !== null ? RestoreLayerResponse.fromPartial(object.restoreLayer) : void 0;
    message.setLayerProps = object.setLayerProps ?? void 0;
    return message;
  }
};
function createBaseNotification2() {
  return { unsavedChangesStatusChanged: void 0 };
}
var Notification2 = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.unsavedChangesStatusChanged !== void 0) {
      writer.uint32(8).bool(message.unsavedChangesStatusChanged);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseNotification2();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.unsavedChangesStatusChanged = reader.bool();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      unsavedChangesStatusChanged: isSet3(object.unsavedChangesStatusChanged) ? globalThis.Boolean(object.unsavedChangesStatusChanged) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.unsavedChangesStatusChanged !== void 0) {
      obj.unsavedChangesStatusChanged = message.unsavedChangesStatusChanged;
    }
    return obj;
  },
  create(base) {
    return Notification2.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseNotification2();
    message.unsavedChangesStatusChanged = object.unsavedChangesStatusChanged ?? void 0;
    return message;
  }
};
function createBaseSaveChangesResponse() {
  return { ok: void 0, err: void 0 };
}
var SaveChangesResponse = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.ok !== void 0) {
      writer.uint32(8).bool(message.ok);
    }
    if (message.err !== void 0) {
      writer.uint32(16).int32(message.err);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseSaveChangesResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.ok = reader.bool();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.err = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      ok: isSet3(object.ok) ? globalThis.Boolean(object.ok) : void 0,
      err: isSet3(object.err) ? saveChangesErrorCodeFromJSON(object.err) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.ok !== void 0) {
      obj.ok = message.ok;
    }
    if (message.err !== void 0) {
      obj.err = saveChangesErrorCodeToJSON(message.err);
    }
    return obj;
  },
  create(base) {
    return SaveChangesResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseSaveChangesResponse();
    message.ok = object.ok ?? void 0;
    message.err = object.err ?? void 0;
    return message;
  }
};
function createBaseSetActivePhysicalLayoutResponse() {
  return { ok: void 0, err: void 0 };
}
var SetActivePhysicalLayoutResponse = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.ok !== void 0) {
      Keymap.encode(message.ok, writer.uint32(10).fork()).ldelim();
    }
    if (message.err !== void 0) {
      writer.uint32(16).int32(message.err);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseSetActivePhysicalLayoutResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.ok = Keymap.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.err = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      ok: isSet3(object.ok) ? Keymap.fromJSON(object.ok) : void 0,
      err: isSet3(object.err) ? setActivePhysicalLayoutErrorCodeFromJSON(object.err) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.ok !== void 0) {
      obj.ok = Keymap.toJSON(message.ok);
    }
    if (message.err !== void 0) {
      obj.err = setActivePhysicalLayoutErrorCodeToJSON(message.err);
    }
    return obj;
  },
  create(base) {
    return SetActivePhysicalLayoutResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseSetActivePhysicalLayoutResponse();
    message.ok = object.ok !== void 0 && object.ok !== null ? Keymap.fromPartial(object.ok) : void 0;
    message.err = object.err ?? void 0;
    return message;
  }
};
function createBaseMoveLayerResponse() {
  return { ok: void 0, err: void 0 };
}
var MoveLayerResponse = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.ok !== void 0) {
      Keymap.encode(message.ok, writer.uint32(10).fork()).ldelim();
    }
    if (message.err !== void 0) {
      writer.uint32(16).int32(message.err);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseMoveLayerResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.ok = Keymap.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.err = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      ok: isSet3(object.ok) ? Keymap.fromJSON(object.ok) : void 0,
      err: isSet3(object.err) ? moveLayerErrorCodeFromJSON(object.err) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.ok !== void 0) {
      obj.ok = Keymap.toJSON(message.ok);
    }
    if (message.err !== void 0) {
      obj.err = moveLayerErrorCodeToJSON(message.err);
    }
    return obj;
  },
  create(base) {
    return MoveLayerResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseMoveLayerResponse();
    message.ok = object.ok !== void 0 && object.ok !== null ? Keymap.fromPartial(object.ok) : void 0;
    message.err = object.err ?? void 0;
    return message;
  }
};
function createBaseAddLayerResponse() {
  return { ok: void 0, err: void 0 };
}
var AddLayerResponse = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.ok !== void 0) {
      AddLayerResponseDetails.encode(message.ok, writer.uint32(10).fork()).ldelim();
    }
    if (message.err !== void 0) {
      writer.uint32(16).int32(message.err);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseAddLayerResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.ok = AddLayerResponseDetails.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.err = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      ok: isSet3(object.ok) ? AddLayerResponseDetails.fromJSON(object.ok) : void 0,
      err: isSet3(object.err) ? addLayerErrorCodeFromJSON(object.err) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.ok !== void 0) {
      obj.ok = AddLayerResponseDetails.toJSON(message.ok);
    }
    if (message.err !== void 0) {
      obj.err = addLayerErrorCodeToJSON(message.err);
    }
    return obj;
  },
  create(base) {
    return AddLayerResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseAddLayerResponse();
    message.ok = object.ok !== void 0 && object.ok !== null ? AddLayerResponseDetails.fromPartial(object.ok) : void 0;
    message.err = object.err ?? void 0;
    return message;
  }
};
function createBaseAddLayerResponseDetails() {
  return { index: 0, layer: void 0 };
}
var AddLayerResponseDetails = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.index !== 0) {
      writer.uint32(8).uint32(message.index);
    }
    if (message.layer !== void 0) {
      Layer.encode(message.layer, writer.uint32(18).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseAddLayerResponseDetails();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.index = reader.uint32();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.layer = Layer.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      index: isSet3(object.index) ? globalThis.Number(object.index) : 0,
      layer: isSet3(object.layer) ? Layer.fromJSON(object.layer) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.index !== 0) {
      obj.index = Math.round(message.index);
    }
    if (message.layer !== void 0) {
      obj.layer = Layer.toJSON(message.layer);
    }
    return obj;
  },
  create(base) {
    return AddLayerResponseDetails.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseAddLayerResponseDetails();
    message.index = object.index ?? 0;
    message.layer = object.layer !== void 0 && object.layer !== null ? Layer.fromPartial(object.layer) : void 0;
    return message;
  }
};
function createBaseRemoveLayerResponse() {
  return { ok: void 0, err: void 0 };
}
var RemoveLayerResponse = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.ok !== void 0) {
      RemoveLayerOk.encode(message.ok, writer.uint32(10).fork()).ldelim();
    }
    if (message.err !== void 0) {
      writer.uint32(16).int32(message.err);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRemoveLayerResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.ok = RemoveLayerOk.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.err = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      ok: isSet3(object.ok) ? RemoveLayerOk.fromJSON(object.ok) : void 0,
      err: isSet3(object.err) ? removeLayerErrorCodeFromJSON(object.err) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.ok !== void 0) {
      obj.ok = RemoveLayerOk.toJSON(message.ok);
    }
    if (message.err !== void 0) {
      obj.err = removeLayerErrorCodeToJSON(message.err);
    }
    return obj;
  },
  create(base) {
    return RemoveLayerResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRemoveLayerResponse();
    message.ok = object.ok !== void 0 && object.ok !== null ? RemoveLayerOk.fromPartial(object.ok) : void 0;
    message.err = object.err ?? void 0;
    return message;
  }
};
function createBaseRemoveLayerOk() {
  return {};
}
var RemoveLayerOk = {
  encode(_, writer = _m03.Writer.create()) {
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRemoveLayerOk();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(_) {
    return {};
  },
  toJSON(_) {
    const obj = {};
    return obj;
  },
  create(base) {
    return RemoveLayerOk.fromPartial(base ?? {});
  },
  fromPartial(_) {
    const message = createBaseRemoveLayerOk();
    return message;
  }
};
function createBaseRestoreLayerResponse() {
  return { ok: void 0, err: void 0 };
}
var RestoreLayerResponse = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.ok !== void 0) {
      Layer.encode(message.ok, writer.uint32(10).fork()).ldelim();
    }
    if (message.err !== void 0) {
      writer.uint32(16).int32(message.err);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRestoreLayerResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.ok = Layer.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.err = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      ok: isSet3(object.ok) ? Layer.fromJSON(object.ok) : void 0,
      err: isSet3(object.err) ? restoreLayerErrorCodeFromJSON(object.err) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.ok !== void 0) {
      obj.ok = Layer.toJSON(message.ok);
    }
    if (message.err !== void 0) {
      obj.err = restoreLayerErrorCodeToJSON(message.err);
    }
    return obj;
  },
  create(base) {
    return RestoreLayerResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRestoreLayerResponse();
    message.ok = object.ok !== void 0 && object.ok !== null ? Layer.fromPartial(object.ok) : void 0;
    message.err = object.err ?? void 0;
    return message;
  }
};
function createBaseSetLayerBindingRequest() {
  return { layerId: 0, keyPosition: 0, binding: void 0 };
}
var SetLayerBindingRequest = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.layerId !== 0) {
      writer.uint32(8).uint32(message.layerId);
    }
    if (message.keyPosition !== 0) {
      writer.uint32(16).int32(message.keyPosition);
    }
    if (message.binding !== void 0) {
      BehaviorBinding.encode(message.binding, writer.uint32(26).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseSetLayerBindingRequest();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.layerId = reader.uint32();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.keyPosition = reader.int32();
          continue;
        case 3:
          if (tag !== 26) {
            break;
          }
          message.binding = BehaviorBinding.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      layerId: isSet3(object.layerId) ? globalThis.Number(object.layerId) : 0,
      keyPosition: isSet3(object.keyPosition) ? globalThis.Number(object.keyPosition) : 0,
      binding: isSet3(object.binding) ? BehaviorBinding.fromJSON(object.binding) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.layerId !== 0) {
      obj.layerId = Math.round(message.layerId);
    }
    if (message.keyPosition !== 0) {
      obj.keyPosition = Math.round(message.keyPosition);
    }
    if (message.binding !== void 0) {
      obj.binding = BehaviorBinding.toJSON(message.binding);
    }
    return obj;
  },
  create(base) {
    return SetLayerBindingRequest.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseSetLayerBindingRequest();
    message.layerId = object.layerId ?? 0;
    message.keyPosition = object.keyPosition ?? 0;
    message.binding = object.binding !== void 0 && object.binding !== null ? BehaviorBinding.fromPartial(object.binding) : void 0;
    return message;
  }
};
function createBaseMoveLayerRequest() {
  return { startIndex: 0, destIndex: 0 };
}
var MoveLayerRequest = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.startIndex !== 0) {
      writer.uint32(8).uint32(message.startIndex);
    }
    if (message.destIndex !== 0) {
      writer.uint32(16).uint32(message.destIndex);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseMoveLayerRequest();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.startIndex = reader.uint32();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.destIndex = reader.uint32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      startIndex: isSet3(object.startIndex) ? globalThis.Number(object.startIndex) : 0,
      destIndex: isSet3(object.destIndex) ? globalThis.Number(object.destIndex) : 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.startIndex !== 0) {
      obj.startIndex = Math.round(message.startIndex);
    }
    if (message.destIndex !== 0) {
      obj.destIndex = Math.round(message.destIndex);
    }
    return obj;
  },
  create(base) {
    return MoveLayerRequest.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseMoveLayerRequest();
    message.startIndex = object.startIndex ?? 0;
    message.destIndex = object.destIndex ?? 0;
    return message;
  }
};
function createBaseAddLayerRequest() {
  return {};
}
var AddLayerRequest = {
  encode(_, writer = _m03.Writer.create()) {
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseAddLayerRequest();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(_) {
    return {};
  },
  toJSON(_) {
    const obj = {};
    return obj;
  },
  create(base) {
    return AddLayerRequest.fromPartial(base ?? {});
  },
  fromPartial(_) {
    const message = createBaseAddLayerRequest();
    return message;
  }
};
function createBaseRemoveLayerRequest() {
  return { layerIndex: 0 };
}
var RemoveLayerRequest = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.layerIndex !== 0) {
      writer.uint32(8).uint32(message.layerIndex);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRemoveLayerRequest();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.layerIndex = reader.uint32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return { layerIndex: isSet3(object.layerIndex) ? globalThis.Number(object.layerIndex) : 0 };
  },
  toJSON(message) {
    const obj = {};
    if (message.layerIndex !== 0) {
      obj.layerIndex = Math.round(message.layerIndex);
    }
    return obj;
  },
  create(base) {
    return RemoveLayerRequest.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRemoveLayerRequest();
    message.layerIndex = object.layerIndex ?? 0;
    return message;
  }
};
function createBaseRestoreLayerRequest() {
  return { layerId: 0, atIndex: 0 };
}
var RestoreLayerRequest = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.layerId !== 0) {
      writer.uint32(8).uint32(message.layerId);
    }
    if (message.atIndex !== 0) {
      writer.uint32(16).uint32(message.atIndex);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRestoreLayerRequest();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.layerId = reader.uint32();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.atIndex = reader.uint32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      layerId: isSet3(object.layerId) ? globalThis.Number(object.layerId) : 0,
      atIndex: isSet3(object.atIndex) ? globalThis.Number(object.atIndex) : 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.layerId !== 0) {
      obj.layerId = Math.round(message.layerId);
    }
    if (message.atIndex !== 0) {
      obj.atIndex = Math.round(message.atIndex);
    }
    return obj;
  },
  create(base) {
    return RestoreLayerRequest.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRestoreLayerRequest();
    message.layerId = object.layerId ?? 0;
    message.atIndex = object.atIndex ?? 0;
    return message;
  }
};
function createBaseSetLayerPropsRequest() {
  return { layerId: 0, name: "" };
}
var SetLayerPropsRequest = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.layerId !== 0) {
      writer.uint32(8).uint32(message.layerId);
    }
    if (message.name !== "") {
      writer.uint32(18).string(message.name);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseSetLayerPropsRequest();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.layerId = reader.uint32();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.name = reader.string();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      layerId: isSet3(object.layerId) ? globalThis.Number(object.layerId) : 0,
      name: isSet3(object.name) ? globalThis.String(object.name) : ""
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.layerId !== 0) {
      obj.layerId = Math.round(message.layerId);
    }
    if (message.name !== "") {
      obj.name = message.name;
    }
    return obj;
  },
  create(base) {
    return SetLayerPropsRequest.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseSetLayerPropsRequest();
    message.layerId = object.layerId ?? 0;
    message.name = object.name ?? "";
    return message;
  }
};
function createBaseKeymap() {
  return { layers: [], availableLayers: 0, maxLayerNameLength: 0 };
}
var Keymap = {
  encode(message, writer = _m03.Writer.create()) {
    for (const v of message.layers) {
      Layer.encode(v, writer.uint32(10).fork()).ldelim();
    }
    if (message.availableLayers !== 0) {
      writer.uint32(16).uint32(message.availableLayers);
    }
    if (message.maxLayerNameLength !== 0) {
      writer.uint32(24).uint32(message.maxLayerNameLength);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseKeymap();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.layers.push(Layer.decode(reader, reader.uint32()));
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.availableLayers = reader.uint32();
          continue;
        case 3:
          if (tag !== 24) {
            break;
          }
          message.maxLayerNameLength = reader.uint32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      layers: globalThis.Array.isArray(object?.layers) ? object.layers.map((e) => Layer.fromJSON(e)) : [],
      availableLayers: isSet3(object.availableLayers) ? globalThis.Number(object.availableLayers) : 0,
      maxLayerNameLength: isSet3(object.maxLayerNameLength) ? globalThis.Number(object.maxLayerNameLength) : 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.layers?.length) {
      obj.layers = message.layers.map((e) => Layer.toJSON(e));
    }
    if (message.availableLayers !== 0) {
      obj.availableLayers = Math.round(message.availableLayers);
    }
    if (message.maxLayerNameLength !== 0) {
      obj.maxLayerNameLength = Math.round(message.maxLayerNameLength);
    }
    return obj;
  },
  create(base) {
    return Keymap.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseKeymap();
    message.layers = object.layers?.map((e) => Layer.fromPartial(e)) || [];
    message.availableLayers = object.availableLayers ?? 0;
    message.maxLayerNameLength = object.maxLayerNameLength ?? 0;
    return message;
  }
};
function createBaseLayer() {
  return { id: 0, name: "", bindings: [] };
}
var Layer = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.id !== 0) {
      writer.uint32(8).uint32(message.id);
    }
    if (message.name !== "") {
      writer.uint32(18).string(message.name);
    }
    for (const v of message.bindings) {
      BehaviorBinding.encode(v, writer.uint32(26).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseLayer();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.id = reader.uint32();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.name = reader.string();
          continue;
        case 3:
          if (tag !== 26) {
            break;
          }
          message.bindings.push(BehaviorBinding.decode(reader, reader.uint32()));
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      id: isSet3(object.id) ? globalThis.Number(object.id) : 0,
      name: isSet3(object.name) ? globalThis.String(object.name) : "",
      bindings: globalThis.Array.isArray(object?.bindings) ? object.bindings.map((e) => BehaviorBinding.fromJSON(e)) : []
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.id !== 0) {
      obj.id = Math.round(message.id);
    }
    if (message.name !== "") {
      obj.name = message.name;
    }
    if (message.bindings?.length) {
      obj.bindings = message.bindings.map((e) => BehaviorBinding.toJSON(e));
    }
    return obj;
  },
  create(base) {
    return Layer.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseLayer();
    message.id = object.id ?? 0;
    message.name = object.name ?? "";
    message.bindings = object.bindings?.map((e) => BehaviorBinding.fromPartial(e)) || [];
    return message;
  }
};
function createBaseBehaviorBinding() {
  return { behaviorId: 0, param1: 0, param2: 0 };
}
var BehaviorBinding = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.behaviorId !== 0) {
      writer.uint32(8).sint32(message.behaviorId);
    }
    if (message.param1 !== 0) {
      writer.uint32(16).uint32(message.param1);
    }
    if (message.param2 !== 0) {
      writer.uint32(24).uint32(message.param2);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseBehaviorBinding();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.behaviorId = reader.sint32();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.param1 = reader.uint32();
          continue;
        case 3:
          if (tag !== 24) {
            break;
          }
          message.param2 = reader.uint32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      behaviorId: isSet3(object.behaviorId) ? globalThis.Number(object.behaviorId) : 0,
      param1: isSet3(object.param1) ? globalThis.Number(object.param1) : 0,
      param2: isSet3(object.param2) ? globalThis.Number(object.param2) : 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.behaviorId !== 0) {
      obj.behaviorId = Math.round(message.behaviorId);
    }
    if (message.param1 !== 0) {
      obj.param1 = Math.round(message.param1);
    }
    if (message.param2 !== 0) {
      obj.param2 = Math.round(message.param2);
    }
    return obj;
  },
  create(base) {
    return BehaviorBinding.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseBehaviorBinding();
    message.behaviorId = object.behaviorId ?? 0;
    message.param1 = object.param1 ?? 0;
    message.param2 = object.param2 ?? 0;
    return message;
  }
};
function createBasePhysicalLayouts() {
  return { activeLayoutIndex: 0, layouts: [] };
}
var PhysicalLayouts = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.activeLayoutIndex !== 0) {
      writer.uint32(8).uint32(message.activeLayoutIndex);
    }
    for (const v of message.layouts) {
      PhysicalLayout.encode(v, writer.uint32(18).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBasePhysicalLayouts();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.activeLayoutIndex = reader.uint32();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.layouts.push(PhysicalLayout.decode(reader, reader.uint32()));
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      activeLayoutIndex: isSet3(object.activeLayoutIndex) ? globalThis.Number(object.activeLayoutIndex) : 0,
      layouts: globalThis.Array.isArray(object?.layouts) ? object.layouts.map((e) => PhysicalLayout.fromJSON(e)) : []
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.activeLayoutIndex !== 0) {
      obj.activeLayoutIndex = Math.round(message.activeLayoutIndex);
    }
    if (message.layouts?.length) {
      obj.layouts = message.layouts.map((e) => PhysicalLayout.toJSON(e));
    }
    return obj;
  },
  create(base) {
    return PhysicalLayouts.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBasePhysicalLayouts();
    message.activeLayoutIndex = object.activeLayoutIndex ?? 0;
    message.layouts = object.layouts?.map((e) => PhysicalLayout.fromPartial(e)) || [];
    return message;
  }
};
function createBasePhysicalLayout() {
  return { name: "", keys: [] };
}
var PhysicalLayout = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.name !== "") {
      writer.uint32(10).string(message.name);
    }
    for (const v of message.keys) {
      KeyPhysicalAttrs.encode(v, writer.uint32(18).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBasePhysicalLayout();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.name = reader.string();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.keys.push(KeyPhysicalAttrs.decode(reader, reader.uint32()));
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      name: isSet3(object.name) ? globalThis.String(object.name) : "",
      keys: globalThis.Array.isArray(object?.keys) ? object.keys.map((e) => KeyPhysicalAttrs.fromJSON(e)) : []
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.name !== "") {
      obj.name = message.name;
    }
    if (message.keys?.length) {
      obj.keys = message.keys.map((e) => KeyPhysicalAttrs.toJSON(e));
    }
    return obj;
  },
  create(base) {
    return PhysicalLayout.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBasePhysicalLayout();
    message.name = object.name ?? "";
    message.keys = object.keys?.map((e) => KeyPhysicalAttrs.fromPartial(e)) || [];
    return message;
  }
};
function createBaseKeyPhysicalAttrs() {
  return { width: 0, height: 0, x: 0, y: 0, r: 0, rx: 0, ry: 0 };
}
var KeyPhysicalAttrs = {
  encode(message, writer = _m03.Writer.create()) {
    if (message.width !== 0) {
      writer.uint32(8).sint32(message.width);
    }
    if (message.height !== 0) {
      writer.uint32(16).sint32(message.height);
    }
    if (message.x !== 0) {
      writer.uint32(24).sint32(message.x);
    }
    if (message.y !== 0) {
      writer.uint32(32).sint32(message.y);
    }
    if (message.r !== 0) {
      writer.uint32(40).sint32(message.r);
    }
    if (message.rx !== 0) {
      writer.uint32(48).sint32(message.rx);
    }
    if (message.ry !== 0) {
      writer.uint32(56).sint32(message.ry);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m03.Reader ? input : _m03.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseKeyPhysicalAttrs();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.width = reader.sint32();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.height = reader.sint32();
          continue;
        case 3:
          if (tag !== 24) {
            break;
          }
          message.x = reader.sint32();
          continue;
        case 4:
          if (tag !== 32) {
            break;
          }
          message.y = reader.sint32();
          continue;
        case 5:
          if (tag !== 40) {
            break;
          }
          message.r = reader.sint32();
          continue;
        case 6:
          if (tag !== 48) {
            break;
          }
          message.rx = reader.sint32();
          continue;
        case 7:
          if (tag !== 56) {
            break;
          }
          message.ry = reader.sint32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      width: isSet3(object.width) ? globalThis.Number(object.width) : 0,
      height: isSet3(object.height) ? globalThis.Number(object.height) : 0,
      x: isSet3(object.x) ? globalThis.Number(object.x) : 0,
      y: isSet3(object.y) ? globalThis.Number(object.y) : 0,
      r: isSet3(object.r) ? globalThis.Number(object.r) : 0,
      rx: isSet3(object.rx) ? globalThis.Number(object.rx) : 0,
      ry: isSet3(object.ry) ? globalThis.Number(object.ry) : 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.width !== 0) {
      obj.width = Math.round(message.width);
    }
    if (message.height !== 0) {
      obj.height = Math.round(message.height);
    }
    if (message.x !== 0) {
      obj.x = Math.round(message.x);
    }
    if (message.y !== 0) {
      obj.y = Math.round(message.y);
    }
    if (message.r !== 0) {
      obj.r = Math.round(message.r);
    }
    if (message.rx !== 0) {
      obj.rx = Math.round(message.rx);
    }
    if (message.ry !== 0) {
      obj.ry = Math.round(message.ry);
    }
    return obj;
  },
  create(base) {
    return KeyPhysicalAttrs.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseKeyPhysicalAttrs();
    message.width = object.width ?? 0;
    message.height = object.height ?? 0;
    message.x = object.x ?? 0;
    message.y = object.y ?? 0;
    message.r = object.r ?? 0;
    message.rx = object.rx ?? 0;
    message.ry = object.ry ?? 0;
    return message;
  }
};
function isSet3(value) {
  return value !== null && value !== void 0;
}

// node_modules/@zmkfirmware/zmk-studio-ts-client/lib/meta.js
var _m04 = __toESM(require_minimal2(), 1);
var ErrorConditions;
(function(ErrorConditions2) {
  ErrorConditions2[ErrorConditions2["GENERIC"] = 0] = "GENERIC";
  ErrorConditions2[ErrorConditions2["UNLOCK_REQUIRED"] = 1] = "UNLOCK_REQUIRED";
  ErrorConditions2[ErrorConditions2["RPC_NOT_FOUND"] = 2] = "RPC_NOT_FOUND";
  ErrorConditions2[ErrorConditions2["MSG_DECODE_FAILED"] = 3] = "MSG_DECODE_FAILED";
  ErrorConditions2[ErrorConditions2["MSG_ENCODE_FAILED"] = 4] = "MSG_ENCODE_FAILED";
  ErrorConditions2[ErrorConditions2["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
})(ErrorConditions || (ErrorConditions = {}));
function errorConditionsFromJSON(object) {
  switch (object) {
    case 0:
    case "GENERIC":
      return ErrorConditions.GENERIC;
    case 1:
    case "UNLOCK_REQUIRED":
      return ErrorConditions.UNLOCK_REQUIRED;
    case 2:
    case "RPC_NOT_FOUND":
      return ErrorConditions.RPC_NOT_FOUND;
    case 3:
    case "MSG_DECODE_FAILED":
      return ErrorConditions.MSG_DECODE_FAILED;
    case 4:
    case "MSG_ENCODE_FAILED":
      return ErrorConditions.MSG_ENCODE_FAILED;
    case -1:
    case "UNRECOGNIZED":
    default:
      return ErrorConditions.UNRECOGNIZED;
  }
}
function errorConditionsToJSON(object) {
  switch (object) {
    case ErrorConditions.GENERIC:
      return "GENERIC";
    case ErrorConditions.UNLOCK_REQUIRED:
      return "UNLOCK_REQUIRED";
    case ErrorConditions.RPC_NOT_FOUND:
      return "RPC_NOT_FOUND";
    case ErrorConditions.MSG_DECODE_FAILED:
      return "MSG_DECODE_FAILED";
    case ErrorConditions.MSG_ENCODE_FAILED:
      return "MSG_ENCODE_FAILED";
    case ErrorConditions.UNRECOGNIZED:
    default:
      return "UNRECOGNIZED";
  }
}
function createBaseResponse4() {
  return { noResponse: void 0, simpleError: void 0 };
}
var Response4 = {
  encode(message, writer = _m04.Writer.create()) {
    if (message.noResponse !== void 0) {
      writer.uint32(8).bool(message.noResponse);
    }
    if (message.simpleError !== void 0) {
      writer.uint32(16).int32(message.simpleError);
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m04.Reader ? input : _m04.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseResponse4();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.noResponse = reader.bool();
          continue;
        case 2:
          if (tag !== 16) {
            break;
          }
          message.simpleError = reader.int32();
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      noResponse: isSet4(object.noResponse) ? globalThis.Boolean(object.noResponse) : void 0,
      simpleError: isSet4(object.simpleError) ? errorConditionsFromJSON(object.simpleError) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.noResponse !== void 0) {
      obj.noResponse = message.noResponse;
    }
    if (message.simpleError !== void 0) {
      obj.simpleError = errorConditionsToJSON(message.simpleError);
    }
    return obj;
  },
  create(base) {
    return Response4.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseResponse4();
    message.noResponse = object.noResponse ?? void 0;
    message.simpleError = object.simpleError ?? void 0;
    return message;
  }
};
function isSet4(value) {
  return value !== null && value !== void 0;
}

// node_modules/@zmkfirmware/zmk-studio-ts-client/lib/studio.js
function createBaseRequest4() {
  return { requestId: 0, core: void 0, behaviors: void 0, keymap: void 0 };
}
var Request4 = {
  encode(message, writer = _m05.Writer.create()) {
    if (message.requestId !== 0) {
      writer.uint32(8).uint32(message.requestId);
    }
    if (message.core !== void 0) {
      Request2.encode(message.core, writer.uint32(26).fork()).ldelim();
    }
    if (message.behaviors !== void 0) {
      Request.encode(message.behaviors, writer.uint32(34).fork()).ldelim();
    }
    if (message.keymap !== void 0) {
      Request3.encode(message.keymap, writer.uint32(42).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m05.Reader ? input : _m05.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRequest4();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.requestId = reader.uint32();
          continue;
        case 3:
          if (tag !== 26) {
            break;
          }
          message.core = Request2.decode(reader, reader.uint32());
          continue;
        case 4:
          if (tag !== 34) {
            break;
          }
          message.behaviors = Request.decode(reader, reader.uint32());
          continue;
        case 5:
          if (tag !== 42) {
            break;
          }
          message.keymap = Request3.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      requestId: isSet5(object.requestId) ? globalThis.Number(object.requestId) : 0,
      core: isSet5(object.core) ? Request2.fromJSON(object.core) : void 0,
      behaviors: isSet5(object.behaviors) ? Request.fromJSON(object.behaviors) : void 0,
      keymap: isSet5(object.keymap) ? Request3.fromJSON(object.keymap) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.requestId !== 0) {
      obj.requestId = Math.round(message.requestId);
    }
    if (message.core !== void 0) {
      obj.core = Request2.toJSON(message.core);
    }
    if (message.behaviors !== void 0) {
      obj.behaviors = Request.toJSON(message.behaviors);
    }
    if (message.keymap !== void 0) {
      obj.keymap = Request3.toJSON(message.keymap);
    }
    return obj;
  },
  create(base) {
    return Request4.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRequest4();
    message.requestId = object.requestId ?? 0;
    message.core = object.core !== void 0 && object.core !== null ? Request2.fromPartial(object.core) : void 0;
    message.behaviors = object.behaviors !== void 0 && object.behaviors !== null ? Request.fromPartial(object.behaviors) : void 0;
    message.keymap = object.keymap !== void 0 && object.keymap !== null ? Request3.fromPartial(object.keymap) : void 0;
    return message;
  }
};
function createBaseResponse5() {
  return { requestResponse: void 0, notification: void 0 };
}
var Response5 = {
  encode(message, writer = _m05.Writer.create()) {
    if (message.requestResponse !== void 0) {
      RequestResponse.encode(message.requestResponse, writer.uint32(10).fork()).ldelim();
    }
    if (message.notification !== void 0) {
      Notification3.encode(message.notification, writer.uint32(18).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m05.Reader ? input : _m05.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseResponse5();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 10) {
            break;
          }
          message.requestResponse = RequestResponse.decode(reader, reader.uint32());
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.notification = Notification3.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      requestResponse: isSet5(object.requestResponse) ? RequestResponse.fromJSON(object.requestResponse) : void 0,
      notification: isSet5(object.notification) ? Notification3.fromJSON(object.notification) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.requestResponse !== void 0) {
      obj.requestResponse = RequestResponse.toJSON(message.requestResponse);
    }
    if (message.notification !== void 0) {
      obj.notification = Notification3.toJSON(message.notification);
    }
    return obj;
  },
  create(base) {
    return Response5.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseResponse5();
    message.requestResponse = object.requestResponse !== void 0 && object.requestResponse !== null ? RequestResponse.fromPartial(object.requestResponse) : void 0;
    message.notification = object.notification !== void 0 && object.notification !== null ? Notification3.fromPartial(object.notification) : void 0;
    return message;
  }
};
function createBaseRequestResponse() {
  return { requestId: 0, meta: void 0, core: void 0, behaviors: void 0, keymap: void 0 };
}
var RequestResponse = {
  encode(message, writer = _m05.Writer.create()) {
    if (message.requestId !== 0) {
      writer.uint32(8).uint32(message.requestId);
    }
    if (message.meta !== void 0) {
      Response4.encode(message.meta, writer.uint32(18).fork()).ldelim();
    }
    if (message.core !== void 0) {
      Response2.encode(message.core, writer.uint32(26).fork()).ldelim();
    }
    if (message.behaviors !== void 0) {
      Response.encode(message.behaviors, writer.uint32(34).fork()).ldelim();
    }
    if (message.keymap !== void 0) {
      Response3.encode(message.keymap, writer.uint32(42).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m05.Reader ? input : _m05.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseRequestResponse();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 1:
          if (tag !== 8) {
            break;
          }
          message.requestId = reader.uint32();
          continue;
        case 2:
          if (tag !== 18) {
            break;
          }
          message.meta = Response4.decode(reader, reader.uint32());
          continue;
        case 3:
          if (tag !== 26) {
            break;
          }
          message.core = Response2.decode(reader, reader.uint32());
          continue;
        case 4:
          if (tag !== 34) {
            break;
          }
          message.behaviors = Response.decode(reader, reader.uint32());
          continue;
        case 5:
          if (tag !== 42) {
            break;
          }
          message.keymap = Response3.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      requestId: isSet5(object.requestId) ? globalThis.Number(object.requestId) : 0,
      meta: isSet5(object.meta) ? Response4.fromJSON(object.meta) : void 0,
      core: isSet5(object.core) ? Response2.fromJSON(object.core) : void 0,
      behaviors: isSet5(object.behaviors) ? Response.fromJSON(object.behaviors) : void 0,
      keymap: isSet5(object.keymap) ? Response3.fromJSON(object.keymap) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.requestId !== 0) {
      obj.requestId = Math.round(message.requestId);
    }
    if (message.meta !== void 0) {
      obj.meta = Response4.toJSON(message.meta);
    }
    if (message.core !== void 0) {
      obj.core = Response2.toJSON(message.core);
    }
    if (message.behaviors !== void 0) {
      obj.behaviors = Response.toJSON(message.behaviors);
    }
    if (message.keymap !== void 0) {
      obj.keymap = Response3.toJSON(message.keymap);
    }
    return obj;
  },
  create(base) {
    return RequestResponse.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseRequestResponse();
    message.requestId = object.requestId ?? 0;
    message.meta = object.meta !== void 0 && object.meta !== null ? Response4.fromPartial(object.meta) : void 0;
    message.core = object.core !== void 0 && object.core !== null ? Response2.fromPartial(object.core) : void 0;
    message.behaviors = object.behaviors !== void 0 && object.behaviors !== null ? Response.fromPartial(object.behaviors) : void 0;
    message.keymap = object.keymap !== void 0 && object.keymap !== null ? Response3.fromPartial(object.keymap) : void 0;
    return message;
  }
};
function createBaseNotification3() {
  return { core: void 0, keymap: void 0 };
}
var Notification3 = {
  encode(message, writer = _m05.Writer.create()) {
    if (message.core !== void 0) {
      Notification.encode(message.core, writer.uint32(18).fork()).ldelim();
    }
    if (message.keymap !== void 0) {
      Notification2.encode(message.keymap, writer.uint32(42).fork()).ldelim();
    }
    return writer;
  },
  decode(input, length) {
    const reader = input instanceof _m05.Reader ? input : _m05.Reader.create(input);
    let end = length === void 0 ? reader.len : reader.pos + length;
    const message = createBaseNotification3();
    while (reader.pos < end) {
      const tag = reader.uint32();
      switch (tag >>> 3) {
        case 2:
          if (tag !== 18) {
            break;
          }
          message.core = Notification.decode(reader, reader.uint32());
          continue;
        case 5:
          if (tag !== 42) {
            break;
          }
          message.keymap = Notification2.decode(reader, reader.uint32());
          continue;
      }
      if ((tag & 7) === 4 || tag === 0) {
        break;
      }
      reader.skipType(tag & 7);
    }
    return message;
  },
  fromJSON(object) {
    return {
      core: isSet5(object.core) ? Notification.fromJSON(object.core) : void 0,
      keymap: isSet5(object.keymap) ? Notification2.fromJSON(object.keymap) : void 0
    };
  },
  toJSON(message) {
    const obj = {};
    if (message.core !== void 0) {
      obj.core = Notification.toJSON(message.core);
    }
    if (message.keymap !== void 0) {
      obj.keymap = Notification2.toJSON(message.keymap);
    }
    return obj;
  },
  create(base) {
    return Notification3.fromPartial(base ?? {});
  },
  fromPartial(object) {
    const message = createBaseNotification3();
    message.core = object.core !== void 0 && object.core !== null ? Notification.fromPartial(object.core) : void 0;
    message.keymap = object.keymap !== void 0 && object.keymap !== null ? Notification2.fromPartial(object.keymap) : void 0;
    return message;
  }
};
function isSet5(value) {
  return value !== null && value !== void 0;
}

// node_modules/@zmkfirmware/zmk-studio-ts-client/lib/framing.js
var FRAMING_SOF = 171;
var FRAMING_ESC = 172;
var FRAMING_EOF = 173;
function get_encoder() {
  return {
    transform: (chunk, controller) => {
      if (chunk instanceof Uint8Array) {
        controller.enqueue(new Uint8Array([FRAMING_SOF]));
        let next_start_index = 0;
        for (let i = 0; i < chunk.length; i++) {
          switch (chunk[i]) {
            case FRAMING_SOF:
            case FRAMING_ESC:
            case FRAMING_EOF:
              controller.enqueue(chunk.subarray(next_start_index, i));
              controller.enqueue(new Uint8Array([FRAMING_ESC]));
              next_start_index = i;
          }
        }
        if (next_start_index < chunk.length) {
          controller.enqueue(chunk.subarray(next_start_index, chunk.length));
        }
        controller.enqueue(new Uint8Array([FRAMING_EOF]));
      } else {
        return controller.error("Only Uint8Array chunks are able to be handled");
      }
    }
  };
}
var DecodeState;
(function(DecodeState2) {
  DecodeState2[DecodeState2["IDLE"] = 0] = "IDLE";
  DecodeState2[DecodeState2["AWAITING_DATA"] = 1] = "AWAITING_DATA";
  DecodeState2[DecodeState2["ESCAPED"] = 2] = "ESCAPED";
})(DecodeState || (DecodeState = {}));
function get_decoder() {
  let state = DecodeState.IDLE;
  let data = [];
  let process = (b, controller) => {
    switch (state) {
      case DecodeState.IDLE:
        switch (b) {
          case FRAMING_SOF:
            state = DecodeState.AWAITING_DATA;
            break;
          default:
            return controller.error("Expected SoF to start decoding");
        }
        break;
      case DecodeState.AWAITING_DATA:
        switch (b) {
          case FRAMING_SOF:
            return controller.error("Unexpected SoF mid-frame");
          case FRAMING_ESC:
            state = DecodeState.ESCAPED;
            break;
          case FRAMING_EOF:
            controller.enqueue(new Uint8Array(data));
            data = [];
            state = DecodeState.IDLE;
            break;
          default:
            data.push(b);
            break;
        }
        break;
      case DecodeState.ESCAPED:
        data.push(b);
        state = DecodeState.AWAITING_DATA;
        break;
    }
    return true;
  };
  return {
    transform(chunk, controller) {
      if (chunk instanceof Uint8Array) {
        for (let i = 0; i < chunk.length; i++) {
          let b = chunk[i];
          if (!process(b, controller)) {
            throw "Failed to process the byte";
          }
        }
      } else if (typeof chunk == "number") {
        process(chunk, controller);
      } else {
        return controller.error("Only Uint8Array chunks are able to be handled");
      }
    }
  };
}
export {
  Request4 as Request,
  Response5 as Response,
  get_decoder,
  get_encoder
};
