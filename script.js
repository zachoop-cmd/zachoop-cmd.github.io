(function () {
  var canvas = document.querySelector(".mesh");
  if (!canvas || !canvas.getContext) return;

  var stage = canvas.closest(".stage");
  var ctx = canvas.getContext("2d", { alpha: true });
  if (!stage || !ctx) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var nodes = [];
  var width = 0;
  var height = 0;
  var running = false;
  var frame = 0;
  var pointer = { x: -9999, y: -9999, active: false };

  function resize() {
    var rect = stage.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (reduce.matches) draw(false);
  }

  function seed() {
    var count = width < 720 ? 28 : 52;
    var next = [];
    var i;
    for (i = 0; i < count; i++) {
      var prev = nodes[i];
      next.push({
        x: prev ? Math.max(0, Math.min(width, prev.x)) : Math.random() * width,
        y: prev ? Math.max(0, Math.min(height, prev.y)) : Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.15 + 0.55
      });
    }
    nodes = next;
  }

  function draw(animate) {
    ctx.clearRect(0, 0, width, height);
    var linkDist = width < 720 ? 108 : 138;
    var i;
    var j;

    if (animate) {
      for (i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
        if (pointer.active) {
          var dx = pointer.x - n.x;
          var dy = pointer.y - n.y;
          var dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < 200) {
            n.vx += (dx / dist) * 0.012;
            n.vy += (dy / dist) * 0.012;
          }
        }
        var speed = Math.hypot(n.vx, n.vy);
        if (speed > 0.42) {
          n.vx = (n.vx / speed) * 0.42;
          n.vy = (n.vy / speed) * 0.42;
        }
      }
    }

    for (i = 0; i < nodes.length; i++) {
      for (j = i + 1; j < nodes.length; j++) {
        var a = nodes[i];
        var b = nodes[j];
        var ddx = a.x - b.x;
        var ddy = a.y - b.y;
        var dist2 = Math.hypot(ddx, ddy);
        if (dist2 < linkDist) {
          ctx.strokeStyle = "rgba(142, 235, 255, " + ((1 - dist2 / linkDist) * 0.32).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    if (pointer.active) {
      var glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 190);
      glow.addColorStop(0, "rgba(130, 230, 255, 0.18)");
      glow.addColorStop(1, "rgba(130, 230, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 190, 0, Math.PI * 2);
      ctx.fill();
    }

    for (i = 0; i < nodes.length; i++) {
      ctx.fillStyle = "rgba(226, 250, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(nodes[i].x, nodes[i].y, nodes[i].r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    if (!running) return;
    draw(!reduce.matches);
    if (!reduce.matches) frame = window.requestAnimationFrame(loop);
  }

  function start() {
    if (running) return;
    running = true;
    loop();
  }

  function stop() {
    running = false;
    window.cancelAnimationFrame(frame);
  }

  function placePointer(clientX, clientY) {
    var rect = stage.getBoundingClientRect();
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
    pointer.active = true;
    if (reduce.matches) draw(false);
  }

  stage.addEventListener("pointermove", function (event) {
    placePointer(event.clientX, event.clientY);
  });
  stage.addEventListener("pointerleave", function () {
    pointer.active = false;
    if (reduce.matches) draw(false);
  });

  if ("ResizeObserver" in window) {
    var observer = new ResizeObserver(resize);
    observer.observe(stage);
  } else {
    window.addEventListener("resize", resize);
  }

  if ("IntersectionObserver" in window) {
    var visibility = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !document.hidden) start();
      else stop();
    });
    visibility.observe(stage);
  } else {
    start();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });

  if (reduce.addEventListener) {
    reduce.addEventListener("change", function () {
      stop();
      draw(false);
      if (!reduce.matches && !document.hidden) start();
    });
  }

  resize();
  start();
})();
