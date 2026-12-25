function makeArm() {
  const T = THREE,
    c = document.createElement("canvas"),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(29, 1, 0.1, 100);
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  } catch (e) {}
  const env = document.createElement("canvas");
  env.width = 512;
  env.height = 256;
  let ctx = env.getContext("2d");
  for (let i = 0; i < 512; i++) {
    let g = ctx.createLinearGradient(0, 0, 0, 256);
    [
      "#ecedff",
      "#ffffff",
      "#b2c6ec",
      i % 150 < 60 ? "#fcffff" : "#475676",
      "#26304a",
      "#acbcd7",
      "#fafaff",
    ].forEach((s, j) =>
      g.addColorStop([0, 0.23, 0.39, 0.47, 0.53, 0.62, 1][j], s),
    );
    ctx.fillStyle = g;
    ctx.fillRect(i, 0, 1, 256);
  }
  let tex = new T.CanvasTexture(env);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.colorSpace = T.SRGBColorSpace;
  function mat(color, metalness = 0.12, roughness = 0.27) {
    return new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      envMap: tex,
      envMapIntensity: 1.15,
    });
  }
  let ivory = mat(0xe1e2ed),
    chrome = mat(0xd1d6e0, 0.93, 0.15),
    rim = mat(0x888da5, 0.78),
    black = mat(0x222836, 0.54),
    rubber = mat(0x101624, 0.15),
    glass = new T.MeshBasicMaterial({
      color: 0x65ddff,
      opacity: 0.21,
      transparent: true,
      depthWrite: false,
    }),
    light = new T.MeshBasicMaterial({ color: 0x8974ff }),
    ice = new T.MeshBasicMaterial({ color: 0x99fbff });
  scene.add(new T.HemisphereLight(0xfffaff, 0xb5b5dd, 1.22));
  for (let [x, y, z, v, color] of [
    [4, 7, 4, 1.35, 0xfffaff],
    [-5, 4, -3, 2.3, 0xf0faff],
    [-4, 1, 2, 0.55, 0xffe8f5],
  ]) {
    let l = new T.DirectionalLight(color, v);
    l.position.set(x, y, z);
    scene.add(l);
  }
  function add(parent, obj, x = 0, y = 0, z = 0) {
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  const mesh = (p, g, m, ...a) => add(p, new T.Mesh(g, m), ...a),
    group = (p, ...a) => add(p, new T.Group(), ...a);
  function cyl(p, m, r, h, y, x = 0, z = 0) {
    return mesh(p, new T.CylinderGeometry(r, r, h, 64), m, x, y, z);
  }
  function lathe(p, m, arr) {
    return mesh(
      p,
      new T.LatheGeometry(
        arr.map(([y, r]) => new T.Vector2(r, y)),
        72,
      ),
      m,
    );
  }
  const box = (p, m, w, h, d, x, y, z) =>
    mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z);
  let base = group(scene, -1.21, 0, 0);
  cyl(base, ivory, 2.66, 0.26, -0.147, 1.17);
  cyl(base, chrome, 2.64, 0.035, -0.29, 1.17);
  let shadow = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.12,
    color: 0x313665,
  });
  for (let i = 0; i < 4; i++)
    cyl(base, shadow, 0.76 + i * 0.09, 0.001, 0.002 + i * 0.001);
  cyl(base, chrome, 0.85, 0.09, 0.06);
  cyl(base, rim, 0.71, 0.12, 0.155);
  cyl(base, chrome, 0.69, 0.08, 0.25);
  cyl(base, rubber, 0.59, 0.15, 0.36);
  cyl(base, light, 0.598, 0.031, 0.418);
  lathe(base, ivory, [
    [0.425, 0.6],
    [0.48, 0.615],
    [0.56, 0.611],
    [0.86, 0.55],
    [1.1, 0.495],
    [1.24, 0.41],
    [1.36, 0.24],
    [1.4, 0],
  ]);
  for (let i = 0; i < 12; i++)
    cyl(
      base,
      black,
      0.035,
      0.016,
      0.113,
      0.77 * Math.cos(i * 0.524),
      0.77 * Math.sin(i * 0.524),
    );
  const pts = [
    [-1.21, 1, 0],
    [0.17, 2.97, 0],
    [1.93, 2.11, 0],
    [2.42, 1.16, 0],
  ];
  let covers = [],
    gears = [];
  function joint(i, r) {
    let j = group(scene, ...pts[i]);
    j.rotation.x = Math.PI / 2;
    cyl(j, ivory, r, 0.76 * r, 0);
    for (let side of [-1, 1]) {
      let q = group(j);
      q.rotation.x = side < 0 ? Math.PI : 0;
      lathe(q, ivory, [
        [0.37 * r, r],
        [0.59 * r, 0.99 * r],
        [0.71 * r, 0.95 * r],
        [0.79 * r, 0.89 * r],
        [0.81 * r, 0.81 * r],
        [0.81 * r, 0],
      ]);
      cyl(q, rim, r * 0.8, r * 0.048, r * 0.816);
      cyl(q, chrome, r * 0.76, r * 0.058, r * 0.85);
      const cover = group(q);
      if (side > 0) covers.push(cover);
      cyl(cover, black, 0.711 * r, 0.08 * r, 0.916 * r);
      cyl(cover, rubber, 0.65 * r, 0.015 * r, 0.958 * r);
      cyl(cover, black, 0.615 * r, 0.012 * r, 0.971 * r);
      for (let k = 0; k < 8; k++)
        cyl(
          cover,
          rim,
          0.021 * r,
          0.014 * r,
          0.973 * r,
          0.675 * r * Math.cos(k * 0.7854),
          0.675 * r * Math.sin(k * 0.7854),
        );
      if (side > 0) {
        let mech = group(q, 0, 0.9 * r);
        gears.push(mech);
        for (let k = 0; k < 6; k++)
          cyl(
            mech,
            [black, chrome, rim, chrome, black, light][k],
            r * (0.73 - k * 0.117),
            0.026,
            0.042 * k,
          );
        for (let k = 0; k < 32; k++) {
          let w = group(mech);
          w.rotation.y = (k * Math.PI) / 16;
          box(w, chrome, 0.044, 0.105, 0.09, 0, 0.065, r * 0.608);
        }
        cyl(mech, glass, 0.85 * r, 0.36, 0.13);
        cyl(mech, ice, 0.86 * r, 0.011, 0.29);
      }
    }
  }
  [0.523, 0.437, 0.31].forEach((r, i) => joint(i, r));
  function link(i, r, a) {
    let [x, y, z] = pts[i],
      [xx, yy] = pts[i + 1],
      h = Math.hypot(xx - x, yy - y),
      g = group(scene, x, y, 0);
    g.rotation.z = -Math.atan2(xx - x, yy - y);
    lathe(g, ivory, [
      [0.02, r],
      [0.2 * h, r * 0.99],
      [0.4 * h, r * 0.87],
      [0.73 * h, a * 0.97],
      [0.94 * h, a],
      [h, a],
    ]);
    if (i == 2) {
      cyl(g, chrome, a * 1.02, 0.07, h * 0.71);
      cyl(g, black, a, 0.13, h * 0.8);
      cyl(g, chrome, a, 0.065, h * 0.895);
      cyl(g, black, a, 0.18, h + 0.016);
      cyl(g, ivory, a * 1.02, 0.18, h + 0.18);
      cyl(g, rim, a, 0.048, h + 0.28);
      for (let s of [-1, 1]) {
        let finger = group(g, s * 0.142, h + 0.3);
        finger.rotation.z = -s * 0.26;
        box(finger, chrome, 0.079, 0.27, 0.165, 0, 0.11, 0);
        let end = group(finger, 0, 0.23);
        end.rotation.z = s * 0.52;
        box(end, black, 0.078, 0.26, 0.135, 0, 0.1, 0);
        box(end, ivory, 0.04, 0.19, 0.14, s * 0.04, 0.07, 0);
      }
    }
  }
  link(0, 0.46, 0.38);
  link(1, 0.356, 0.27);
  link(2, 0.252, 0.185);
  let host,
    az,
    el,
    zoom,
    detail,
    selected,
    see,
    labels = [],
    pointers = new Map(),
    auto = false;
  function reset() {
    az = 0.15;
    el = 0.17;
    zoom = 1;
    auto = false;
  }
  reset();
  function project(pt) {
    let v = new T.Vector3(...pt).project(cam);
    return [
      ((v.x + 1) * host.clientWidth) / 2,
      ((1 - v.y) * host.clientHeight) / 2,
    ];
  }
  function draw() {
    if (!host?.isConnected || !host.clientWidth) return;
    let w = host.clientWidth,
      h = host.clientHeight,
      aspect = w / h;
    cam.aspect = aspect;
    let d = Math.max(8.25, 10.85 / aspect) / zoom;
    cam.position.set(
      0.56 + d * Math.sin(az) * Math.cos(el),
      1.56 + d * Math.sin(el),
      d * Math.cos(az) * Math.cos(el),
    );
    cam.lookAt(0.56, 1.56, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    covers.forEach((m, i) => {
      m.visible = !(see && i === selected);
      gears[i].visible = !m.visible;
    });
    if (renderer) {
      renderer.setSize(w, h, false);
      renderer.render(scene, cam);
    } else {
      c.width = w;
      c.height = h;
      let a = c.getContext("2d"),
        pp = pts.map(project),
        s = (h * zoom) / 4.3;
      a.lineCap = "round";
      pp.forEach(([x, y], i) => {
        let [u, v] = i ? pp[i - 1] : project([-1.21, 0.14, 0]);
        let g = a.createLinearGradient(x - 0.32 * s, y, x + 0.32 * s, y);
        g.addColorStop(0, "#8b93b3");
        g.addColorStop(0.55, "white");
        g.addColorStop(1, "#b6c1de");
        a.strokeStyle = g;
        a.lineWidth = (0.76 - 0.14 * i) * s;
        a.beginPath();
        a.moveTo(u, v);
        a.lineTo(x, y);
        a.stroke();
        a.fillStyle = see && i == selected ? "#50d6ef" : "#27324a";
        a.beginPath();
        a.arc(x, y, s * (0.29 - 0.056 * i), 0, 7);
        a.fill();
      });
    }
    labels.forEach((l, i) => {
      let [x, y] = project([pts[i][0], pts[i][1], 0.45]);
      l.style.left = x + "px";
      l.style.top = y + "px";
      l.classList.toggle("sel", selected == i && detail);
      l.hidden = x < 0 || x > w || y < 0 || y > h;
    });
  }
  function scale(f) {
    zoom = Math.min(2.65, Math.max(0.62, zoom * f));
    draw();
  }
  let distance = () => {
    let [a, b] = pointers.values();
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    auto = false;
  };
  c.onpointermove = (e) => {
    let p = pointers.get(e.pointerId);
    if (!p) return;
    let old = pointers.size == 2 ? distance() : 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (old) {
      scale(distance() / old);
      return;
    }
    az -= (e.clientX - p[0]) * 0.011;
    el = Math.max(-0.16, Math.min(1.32, el + (e.clientY - p[1]) * 0.008));
    draw();
  };
  c.onlostpointercapture =
    c.onpointercancel =
    c.onpointerup =
      (e) => pointers.delete(e.pointerId);
  c.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      scale(Math.exp(-e.deltaY * 0.0014));
    },
    { passive: false },
  );
  const observer = new ResizeObserver(draw);
  function spin() {
    if (auto && host.isConnected) {
      az += 0.007;
      draw();
      requestAnimationFrame(spin);
    } else auto = false;
  }
  return {
    mount(node, dev, idx, xray) {
      observer.disconnect();
      host = node;
      detail = dev;
      selected = idx;
      see = dev && xray;
      auto = false;
      host.append(c);
      labels = [...node.querySelectorAll(".pin")];
      observer.observe(host);
      draw();
    },
    act(n) {
      if (n == "spin") {
        auto = !auto;
        if (auto) spin();
      } else if (n == "reset") {
        reset();
        draw();
      } else scale(n);
    },
  };
}
