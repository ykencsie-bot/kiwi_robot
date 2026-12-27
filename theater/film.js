/* 魔法劇場「選主題生成」的皮克斯風格演出。
   畫面＝幾段會循環的角色短片（theater/film/*.mp4，說話／微笑各一段）＋道具圖＋單字卡，依照台詞切換鏡頭。
   影片都靜音，聲音由 LiveShow 播。播不動影片時會停在同一個鏡頭的靜態圖，故事照樣能演。 */
(function () {
  var DIR = 'theater/film/', KEYS = ['s_talk', 's_idle', 'l_talk', 'l_idle', 'h_talk', 'h_idle', 'morph'] /* s＝Edward 老師，l＝Oliver，h＝變身後的 Super Oliver 和 Max，morph＝變身 */, pool = {};
  function files(kind) { var c = kind === 'car' ? 'blue2_' : 'red2_'; return KEYS.map(function (k) { return c + k; }).concat(['class2_talk', 'class2_idle']); }
  function video(f) {
    if (pool[f]) return pool[f];
    var v = document.createElement('video');
    v.muted = true; v.loop = !/morph$|reward$/.test(f); v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.disableRemotePlayback = true;
    v.poster = DIR + f + '.jpg'; v.src = DIR + f + '.mp4'; v.className = 'fm-v'; return (pool[f] = v);
  }
  function play(v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  // 在點擊的當下先叫一次 play，iPhone 之後才准我們自己切換影片
  function unlock(kind) { files(kind).forEach(function (f) { play(video(f)); }); play(video('reward')); }
  // 上完課的獎勵動畫（警車變身英雄）：一開始就在背景下載，不讓故事等它
  function reward() { var v = video('reward'); v.className = ''; v.removeAttribute('style'); return v; }
  function image(src) { return new Promise(function (r) { var i = new Image(); i.onload = i.onerror = r; i.src = src; }); }
  function load(kind) {
    return Promise.all(files(kind).map(function (f) {
      var v = video(f);
      return Promise.all([image(v.poster), v.readyState >= 3 ? 0 : new Promise(function (r) { v.addEventListener('canplay', r, { once: true }); v.addEventListener('error', r, { once: true }); })]);
    }).concat((kind === 'car' ? ['car.webp'] : ['box_closed.webp', 'box_open.webp']).map(function (f) { return image(DIR + f); })));
  }
  function create(host, ep, pic, esc) {
    var car = ep.kind === 'car', C = car ? 'blue2_' : 'red2_', all = files(ep.kind), root = document.createElement('div'), cur = '', dead = false;
    root.className = 'fm';
    root.innerHTML = '<div class="fm-cam"></div><div class="fm-prop">' + (car ? '<img src="' + DIR + 'car.webp" alt="">' : '<img class="shut" src="' + DIR + 'box_closed.webp" alt=""><img class="open" src="' + DIR + 'box_open.webp" alt="">') + '</div><div class="fm-glow"></div><div class="fm-cards"></div><div class="fm-board"><b></b><div class="fm-pic"></div></div><div class="fm-fx"></div>';
    host.appendChild(root);
    var q = function (s) { return root.querySelector(s); }, cam = q('.fm-cam'), prop = q('.fm-prop'), glow = q('.fm-glow'), cards = q('.fm-cards'), board = q('.fm-board'), word = q('.fm-board b'), bpic = q('.fm-pic'), fx = q('.fm-fx');
    try { video('reward').pause(); } catch (e) {}
    all.forEach(function (f) { var v = video(f); v.style.opacity = 0; try { v.pause(); } catch (e) {} cam.appendChild(v); });
    var html = {}, setHTML = function (el, k, h) { if (html[k] !== h) { html[k] = h; el.innerHTML = h; } }, cls = function (el, c) { if (el.className !== c) el.className = c; };
    var card = function (i) { var w = ep.target_words[i]; return '<span class="fm-card' + (w.img || w.emo !== '🔤' ? '' : ' txt') + '" data-action="th-bub" data-i="' + i + '" role="button" aria-label="' + esc(w.en) + '">' + pic(w) + '</span>'; };
    function shot(f) {
      if (cur === f) return; var old = cur && pool[cur], v = video(f), cut = !cur || cur.replace(/_(talk|idle)$/, '') !== f.replace(/_(talk|idle)$/, '');
      cur = f; try { if (v.readyState >= 2) v.currentTime = 0; } catch (e) {}
      play(v); all.forEach(function (x) { pool[x].style.zIndex = x === f ? 2 : pool[x] === old ? 1 : 0; });
      v.style.transition = cut ? 'none' : 'opacity .16s linear'; v.style.opacity = 1;
      setTimeout(function () { all.forEach(function (x) { if (x !== cur && !dead) { pool[x].style.transition = 'none'; pool[x].style.opacity = 0; pool[x].pause(); } }); }, cut ? 60 : 220);
    }
    var burst = -1;
    function sparks(id, n, x0) { if (burst === id) return; burst = id; var h = ''; for (var i = 0; i < n; i++) h += '<i style="left:' + (x0 + Math.random() * 46).toFixed(1) + '%;top:' + (6 + Math.random() * 70).toFixed(1) + '%;animation-delay:' + (Math.random() * 0.7).toFixed(2) + 's;--s:' + (0.6 + Math.random()).toFixed(2) + '"></i>'; fx.innerHTML = h; }
    return {
      // t：演到第幾秒；who：誰在說話；lv：聲音大小 0～1
      draw: function (t, who, lv) {
        var sc = null, i; for (i = 0; i < ep.scenes.length; i++) { sc = ep.scenes[i]; if (t < sc.end) break; }
        var L = !!sc.lesson, last = null; ep.scenes.some(function (s) { if (!!s.lesson !== L) return false; return s.lines.some(function (l) { if (l.start - 0.3 <= t) { last = l; return false; } return true; }); });
        var side = L || !last || last.speaker === 'teacher' ? 's' : 'l', talk = !!who;
        // 換 Oliver 變魔法時：箱子打開的同時變身，之後都是 Super Oliver
        var since = sc.morph ? t - sc.pop_at : -1, act = since >= 0 && since < 1.5 ? 'morph' : (since >= 0 || (side === 'l' && last.hero) ? 'h' : side) + (talk ? '_talk' : '_idle');
        shot(L ? (talk ? 'class2_talk' : 'class2_idle') : C + act);
        var k = (t - sc.start) / Math.max(1, sc.end - sc.start); cam.style.transform = L ? '' : 'scale(' + (1.005 + 0.035 * Math.min(1, k)).toFixed(4) + ')';
        cls(root, 'fm' + (L ? ' lesson' : '') + ' ' + side);
        // 道具：魔法箱先搖一搖再打開；超跑從旁邊開進來
        var pop = sc.pop_at != null && t >= sc.pop_at, shake = sc.kind === 'pop' && !pop && t > sc.lines[0].start + 0.3;
        cls(prop, 'fm-prop' + (car ? ' car' : '') + (pop ? ' opened' : '') + (shake ? ' shake' : '') + (sc.kind === 'open' && car && t < sc.start + 0.5 ? ' away' : ''));
        cls(glow, 'fm-glow' + (pop ? ' on' : ''));
        var h = '', cc = 'fm-cards';
        if (!L && pop) h = card(sc.w); else if (sc.kind === 'bye') { h = ep.target_words.map(function (w, j) { return card(j); }).join(''); cc += ' many'; }
        setHTML(cards, 'c', h); cls(cards, cc + (sc.pause_at && t > sc.pause_at ? ' yay' : ''));
        cards.style.transform = who && h ? 'scale(' + (1 + lv * 0.05).toFixed(3) + ')' : '';
        if (L) {
          var b = sc.board || ''; if (html.b !== b) { html.b = b; word.textContent = sc.kind === 'end' ? '' : b; word.className = b === 'ABC' ? 'big' : b.length > 14 ? 'long' : b.length > 9 ? 'mid' : ''; }
          setHTML(bpic, 'p', sc.kind === 'word' ? card(sc.w) + '<!--' + sc.scene_id + '-->' : sc.kind === 'end' ? '<em>⭐</em><em>⭐</em><em>⭐</em>' : '');
          cls(bpic, 'fm-pic' + (sc.pause_at && t > sc.pause_at ? ' yay' : ''));
        }
        var sx = side === 's' ? 50 : 2; // 閃光只灑在道具那一側，不擋臉
        if (sc.pause_at && t > sc.pause_at + 0.05) sparks(sc.scene_id + 0.5, 14, sx); else if (pop) sparks(sc.scene_id, 9, sx); else if (sc.kind === 'end' || sc.kind === 'bye') sparks(sc.scene_id, 18, sx);
      },
      dispose: function () { dead = true; all.forEach(function (f) { try { pool[f].pause(); } catch (e) {} pool[f].remove(); }); root.remove(); }
    };
  }
  window.TheaterFilm = { unlock: unlock, load: load, create: create, files: files, reward: reward };
})();
