const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const paths = {
  home: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  robot:
    "M3 21h13M6 21v-4h7v4M9 17l-5-7 4-4 6 8-3 3M6 6l9-3 3 4-7 4M18 7l3 3-1 4m-4-1-1-3",
  cam: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  ai: "M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z",
  diag: "M2 12h5l3-9 4 18 3-9h5",
  bell: "M3 17h18l-2-4V9a7 7 0 00-14 0v4zM10 21h4",
  profile: "M16 7a4 4 0 11-8 0 4 4 0 118 0M4 21c0-9 16-9 16 0z",
  warn: "M12 3 1 21h22zM12 9v5m0 3v.5",
  arr: "M3 12h17m-7-7 7 7-7 7",
  zoom: "M16 16l6 6M18 10a8 8 0 11-16 0 8 8 0 1116 0M6 10h8m-4-4v8",
  out: "M16 16l6 6M18 10a8 8 0 11-16 0 8 8 0 1116 0M6 10h8",
  spin: "M9 6C-5 8 3 18 17 16c9-2 5-8 0-9m-2 3 1-4 4-1M12 2v20",
  reset: "M4 10a8 8 0 118 10M4 4v6h6",
  list: "M9 5H4v17h16V5h-5M9 3h6v4H9zM8 12h8m-8 5h8",
  play: "M6 4l13 8-13 8Z",
  pause: "M8 4v16M16 4v16",
  prev: "M5 5v14M19 5 8 12l11 7z",
  next: "M19 5v14M5 5l11 7-11 7z",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  close: "M5 5l14 14M5 19 19 5",
  send: "M2 3l20 9-20 9 4-9zM6 12h16",
  check: "M3 12l6 6L21 5",
};
const icon = (k) =>
  '<svg aria-hidden="true" class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const btn = (s, a, c = "", title = "") =>
    `<button class="${c}" onclick="${a}" ${title ? 'title="' + title + '" aria-label="' + title + '"' : ""}>${s}</button>`,
  ic = (i, a, t) => btn(icon(i), a, "round", t),
  row = (k, v) =>
    '<div class="row lines"><span>' + k + "</span><b>" + v + "</b></div>",
  tag = (t) => '<span class="tag">' + t + "</span>",
  titles = ["总览", "设备", "视觉", "AI 助手", "诊断"],
  joints = ["J2 肩关节", "J3 肘关节", "J5 腕关节"],
  arm = makeArm();
let page = 0,
  issue = true,
  joint = 1,
  xray = true,
  frame = 10,
  playing = true,
  marks = true,
  focus = -1,
  range = 5,
  at = 300,
  replay = false,
  step = 0,
  chat = [],
  live = true;
const rate = (i) => [
  30 + 0.13 * Math.sin(i * 0.6),
  issue ? 9.9 + 0.18 * Math.sin(i * 0.8) : 29.9 + 0.1 * Math.sin(i * 0.6),
  issue ? 312 + 7 * Math.sin(i * 0.7) : 4.1 + 0.4 * Math.sin(i * 0.4),
];
const val = (i) => [
  rate(i)[0].toFixed(1),
  rate(i)[1].toFixed(1),
  rate(i)[2].toFixed(issue ? 0 : 1),
];
const age = (t) =>
  !issue || t < 165
    ? 4 + Math.sin(t) * 0.6
    : Math.min(1, (t - 165) / 33) * (312 + 8 * Math.sin((t - 300) / 6)) +
      2 * Math.sin(t - 300);
const time = (t) =>
  new Date((14 * 3600 + 27 * 60 + t) * 1000).toISOString().slice(11, 19);
function go(n) {
  if (location.hash == "#" + n) render();
  else location.hash = n;
}
function popup(name, html) {
  let d = $("dialog");
  d.innerHTML =
    '<div class="row"><h2>' +
    name +
    "</h2>" +
    ic("close", "closePop()", "关闭") +
    "</div>" +
    html;
  d.showModal();
}
function closePop() {
  $("dialog").close();
}
function settings() {
  popup(
    "模拟工况",
    "<p>选择场景后五页同步更新。数据由浏览器生成，不连接真实设备。切换场景会重置本次对话和回放。</p>" +
      ["图像积压", "运行正常"]
        .map((s, i) =>
          btn(
            (issue == !i ? icon("check") : "") + s,
            "setMode(" + i + ")",
            "modalrow " + (issue == !i ? "chosen" : ""),
          ),
        )
        .join("") +
      btn(
        live ? "暂停指标更新" : "继续指标更新",
        "live=!live;closePop();render()",
        "modalrow",
      ),
  );
}
function setMode(i) {
  issue = !i;
  step = 0;
  at = 300;
  chat = [];
  replay = false;
  closePop();
  render();
}
function info() {
  popup(
    "演示用户",
    row("视觉工站 01", "模拟模式") +
      "<p>拖动机械臂旋转视角，滚轮或双指缩放。点击关节查看详情。顶部「模拟模式」可切换工况。</p><p>视觉中心使用合成样张模拟检测，AI 助手按本地规则回答。所有数据仅供体验。</p>",
  );
}
function notice() {
  popup(
    "通知中心",
    issue
      ? "<p>CAM-01 · 图像积压<br>处理速度低于采集速度，请检查回调耗时和处理队列。</p>" +
          btn("查看诊断", "closePop();go(5)", "primary fill")
      : "<p>当前没有异常通知。</p>",
  );
}
let alertBox = () =>
  '<div class="alert ' +
  (!issue ? "ok" : "") +
  '">' +
  icon(issue ? "warn" : "check") +
  (issue ? "图像积压" : "运行正常") +
  "</div>";
function spark(i) {
  let color = ["#00b77c", "#7654ff", "#bd37ed"][i],
    pts = rep(51, (k) => {
      let x = k + step;
      return (
        k * 4 +
        "," +
        (33 +
          Math.sin(x * 0.42 + i) * 9 +
          Math.cos(x * 0.78) * 4 +
          Math.sin(x * 0.14 + i * 9) * 7) +
        " "
      );
    });
  return `<svg viewBox="0 0 200 65" aria-hidden="true"><defs><linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon points="0,65 ${pts}200,65" fill="url(#g${i})"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="3"/></svg>`;
}
function metrics() {
  return (
    '<div class="glass metrics">' +
    ["采集", "处理", "图像年龄"]
      .map(
        (s, i) =>
          `<div class="metric"><div class="value"><b>${s}</b><strong class="num" data-v="${i}">${val(step)[i]}</strong> ${i == 2 ? "ms" : "FPS"}</div>${spark(i)}</div>`,
      )
      .join("") +
    "</div>"
  );
}
const diagButton = () => btn("查看诊断 " + icon("arr"), "go(5)", "primary");
function selectJ(i) {
  joint = i;
  xray = true;
  go(2);
}
function model(dev) {
  let a = [-24, 42, 16][joint],
    x = 100 - 86 * Math.cos(((a + 90) * Math.PI) / 180),
    y = 100 - 86 * Math.sin(((a + 90) * Math.PI) / 180);
  return `<div class="layout"><div class="glass viewer"><div class="float"><h1>${dev ? "设备详情" : "工站总览"}</h1>${dev ? "" : tag("在线")}</div><span class="tip">拖动旋转 · 滚轮缩放</span>
${joints.map((j, i) => btn('<span class="' + (dev ? "" : "hide") + '">' + j + "</span>", "selectJ(" + i + ")", "pin", j)).join("")}
<div class="glass tool">${dev ? '<div class="tab">' + ["实体", "透视"].map((s, i) => btn(s, "xray=" + !!i + ";render()", xray == i ? "active" : "")).join("") + "</div>" : ""}
${ic("spin", "arm.act('spin')", "自动旋转 / 暂停") + ic("zoom", "arm.act(1.16)", "放大") + ic("out", "arm.act(.86)", "缩小") + ic("reset", "arm.act('reset')", "复位")}</div></div>
<aside class="glass">${
    dev
      ? `<div class="row"><h2>${joints[joint]}</h2>${tag("正常")}</div><div class="joint">${joints.map((j, i) => btn(j.split(" ")[0], "selectJ(" + i + ")", i === joint ? "chosen" : "")).join("")}</div>
<div class="gauge"><svg viewBox="0 0 200 110"><path d="M14 100a86 86 0 0 1 172 0" fill="none" stroke="#c5cbe8" stroke-width="11"/><path d="M14 100a86 86 0 0 1 172 0" fill="none" pathLength="180" stroke="#7564ff" stroke-width="11" stroke-dasharray="${a + 90} 180"/><path d="M27 100a73 73 0 0 1 146 0" fill="none" stroke="#9eabd5" stroke-width="7" stroke-dasharray="1 6"/><circle cx="${x}" cy="${y}" r="7" stroke="white" stroke-width="2" fill="#6658ff"/></svg><b>${a}°</b></div>
${row("温度", [36, 38, 31][joint] + " °C") + row("负载", [29, 24, 12][joint] + " %")}<div class="grow"></div>${btn("查看记录 " + icon("arr"), "records()", "primary")}`
      : `<h2 class="row" style="justify-content:start">${icon("list")} 当前任务</h2><div class="soft task"><div class="row"><h3>PCB 外观检测</h3><h3 id="pct" class="purple">68%</h3></div><div class="bar"><i id="prog" style="width:68%"></i></div><img src="pcb.png" alt="检测中的电路板">${btn("进入视觉中心 " + icon("arr"), "go(3)", "fill")}</div>${alertBox() + diagButton()}`
  }</aside></div>${dev ? "" : metrics()}`;
}
function records() {
  popup(
    joints[joint] + " · 模拟记录",
    row("14:32:00", "状态正常") +
      row("14:30:00", "关节自检通过") +
      row("14:27:00", "工站初始化完成"),
  );
}
function vision() {
  return `<div class="layout"><article class="glass"><div class="row"><h2>视觉中心</h2><small>模拟扫描 · 循环回放</small></div><div class="feed"><div id="shot"></div><span class="stamp" style="left:3%">● CAM-01</span><span class="stamp" style="right:3%" id="clock"></span></div>
<input type="range" min="0" max="59" id="seek" aria-label="视频帧" oninput="setFrame(+this.value)"><div class="row">
${ic("pause", "playing=!playing;showFrame()", "播放 / 暂停").replace("<button", '<button id="pause"') + ic("prev", "setFrame((frame+59)%60)", "上一帧") + ic("next", "setFrame((frame+1)%60)", "下一帧")}<div class="strip">${rep(7, (i) => btn("", "setFrame(" + i * 9 + ")", "", "第 " + (i * 9 + 1) + " 帧"))}</div>${ic("full", "enlarge()", "放大画面")}</div></article>
<aside class="glass"><h2>检测结果</h2><h3><strong class="num purple">2</strong> 个目标</h3>${["芯片", "接口"].map((t, i) => btn('<span class="thumb ' + (i ? "alt" : "") + '"></span>' + t + '<b class="purple">' + (99 - 2 * i) + "%</b>", "inspect(" + i + ")", "row")).join("")}<label class="row">显示标注<input class="switch" type="checkbox" ${marks ? "checked" : ""} onchange="marks=this.checked;showFrame()"></label><div class="grow"></div>${alertBox()}${btn("询问 AI 助手", "go(4)", "primary")}</aside></div>${metrics()}`;
}
function inspect(i) {
  focus = focus == i ? -1 : i;
  marks = true;
  playing = false;
  $(".switch").checked = true;
  showFrame();
}
function setFrame(i) {
  frame = i;
  playing = false;
  showFrame();
}
function showFrame() {
  let shift = Math.sin(frame * 0.1) * 1.5;
  $("#shot").innerHTML =
    `<div style="transform:translateX(${shift}%) scale(1.04);position:relative"><img src="pcb.png" alt="模拟 PCB 检测">${
      marks
        ? [
            [30, 43, 21, 25],
            [58, 54, 18, 17],
          ]
            .map(
              ([x, y, w, h], i) =>
                `<div class="bbox" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;opacity:${focus < 0 || i == focus ? 1 : 0.2}"></div>`,
            )
            .join("")
        : ""
    }</div><div class="mark" style="top:${frame * 1.66}%"></div>`;
  $("#clock").textContent =
    time(at - 2 + Math.floor(frame / 30)) +
    "." +
    String(Math.floor(((frame % 30) * 1000) / 30)).padStart(3, "0");
  $("#seek").value = frame;
  $("#pause").innerHTML = icon(playing ? "pause" : "play");
  all(".strip button").forEach((b, i) =>
    b.classList.toggle("chosen", i == Math.floor((frame * 7) / 60)),
  );
  all("aside .row button,.thumb").forEach((e, i) =>
    e.parentElement.classList.toggle("chosen", i == focus),
  );
}
function enlarge() {
  playing = false;
  showFrame();
  popup(
    "CAM-01 · " + $("#clock").textContent,
    '<div class="feed">' +
      $(".feed").innerHTML.replaceAll("id=", "data-copy=") +
      "</div>",
  );
  $("dialog").style.width = "min(95vw,1350px)";
}
$("dialog").onclose = () => ($("dialog").style.width = "");
function evidence(v) {
  return (
    '<div class="soft evidence">' +
    ["采集", "处理"]
      .map(
        (s, i) =>
          '<div class="row"><b>' +
          s +
          '</b><div class="bar grow"><i style="background:' +
          (i ? "#7b63ff" : "#21c994") +
          ";width:" +
          Math.min(100, (v[i] / 30) * 100) +
          '%"></i></div><b>' +
          v[i] +
          " FPS</b></div>",
      )
      .join("") +
    '<div class="row"><small>CAM-01 · ' +
    v[2] +
    " ms</small>" +
    diagButton() +
    "</div></div>"
  );
}
function ask(q) {
  if (!q.trim()) return;
  let v = val(step),
    ans = issue
      ? "采集快于处理，图像可能在排队。建议核对处理耗时与订阅队列。"
      : "采集和处理速率接近，当前画面更新正常。";
  if (/温度|关节|手臂/.test(q))
    ans = "J3 肘关节温度 38 °C，负载 24%，状态正常。可在设备页切换透视视图。";
  else if (/优化|处理办法|解决|改善|怎么办/.test(q))
    ans =
      "先检查单帧处理耗时。如果允许跳过旧帧，可对比订阅深度 10 和 1 的图像年龄。逐件检测还需核实是否漏帧。";
  else if (/目标|识别|芯片/.test(q))
    ans = "样张中标出了芯片和接口，模拟置信度分别为 99% 和 97%。";
  else if (!/延迟|图像|相机|工站|速率|状态|帧率|积压/.test(q))
    ans =
      "本地演示仅支持图像延迟、检测目标、处理建议和关节状态等问题，无法执行设备指令。";
  chat.push([q, ans, v]);
  if (page == 4) messages();
}
function messages() {
  let el = $(".chat");
  el.replaceChildren();
  for (let [q, a, v] of chat) {
    let b = document.createElement("div");
    b.className = "bubble soft user";
    b.textContent = q;
    el.append(b);
    el.insertAdjacentHTML(
      "beforeend",
      '<div class="bubble soft">' + icon("ai") + a + "</div>" + evidence(v),
    );
  }
  el.scrollTop = el.scrollHeight;
}
function assistant() {
  return `<div class="layout"><article class="glass"><div class="row"><h2 class="row"><span class="orb"></span>AI 助手</h2><small>本地模拟问答</small></div><div class="chat" aria-live="polite"></div><div class="toolbox row suggest">${["如何优化？", "识别了哪些目标？", "关节状态如何？"].map((q) => btn(q, "ask('" + q + "')")).join("")}</div><form class="composer soft row" onsubmit="event.preventDefault();ask(this.elements.q.value);this.reset()"><input name="q" aria-label="提问" maxlength="300" placeholder="询问当前工站…"><button aria-label="发送" class="primary">${icon("send")}</button></form></article><aside class="glass"><h2>当前工站</h2><div class="task soft"><img src="pcb.png" alt="电路板"><h3>视觉工站 01</h3><small>CAM-01 · 模拟数据</small></div>${alertBox() + btn(icon("cam") + " 相机画面", "go(3)") + btn(icon("list") + " 运行日志", "logs()")}</aside></div>`;
}
function logs() {
  popup(
    "模拟运行日志",
    row("14:32:00", "采集窗口结束") +
      row("14:30:00", issue ? "图像年龄超过阈值" : "图像更新正常") +
      row("14:27:00", "CAM-01 开始采集"),
  );
}
function chart() {
  let start = 300 - 60 * range,
    X = (t) => 62 + (632 * (t - start)) / (300 - start),
    Y = (v) => 204 - v * 0.46;
  let pts = rep(181, (i) => {
    let t = start + ((300 - start) * i) / 180;
    return X(t) + "," + Y(age(t)) + " ";
  });
  return `<svg viewBox="0 0 725 245" class="chart" role="img" aria-label="图像年龄历史趋势"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#af83ff" stop-opacity=".5"/><stop offset="1" stop-color="#8564ef" stop-opacity=".02"/></linearGradient></defs>
${rep(5, (i) => `<text x="2" y="${209 - i * 46}" font-size="14" fill="#535677">${i * 100} ms</text><path d="M62 ${204 - i * 46}h632" stroke="${i == 1 ? "#8c74d7" : "#b6bfdf"}" stroke-dasharray="${i == 1 ? "6 4" : "0"}"/>`)}
<polygon points="62,204 ${pts}694,204" fill="url(#area)"/><polyline points="${pts}" stroke="#7c46f2" stroke-width="3" fill="none"/>${rep(4, (i) => '<text x="' + (62 + i * 210) + '" y="235" text-anchor="middle" fill="#4a5078">' + time(start + range * 20 * i).slice(0, 5) + "</text>")}
<path d="M${X(at)} 14V204" stroke="#fc982a" stroke-width="2"/><circle cx="${X(at)}" cy="${Y(age(at))}" r="6" fill="#fc982a" stroke="white" stroke-width="2"/></svg>`;
}
function diagnostics() {
  return `<div class="layout"><div class="stack">
<article class="glass grow"><div class="row"><h2>诊断中心</h2><select aria-label="时间范围" onchange="range=+this.value;at=Math.max(300-range*60,at);render()">${[5, 15, 30].map((n) => '<option value="' + n + '" ' + (n == range ? "selected" : "") + ">" + n + " 分钟</option>").join("")}</select></div>
<div class="row"><h3>图像年龄　<strong class="num" id="age"></strong> ms</h3><small>CAM-01</small></div><div id="plot"></div></article>
<article class="glass"><div class="row"><h3>事件回放</h3><b id="moment"></b>${btn("查看此时画面", "playing=false;frame=59;go(3)")}</div><div class="row">${ic("play", "playLog()", "播放 / 暂停").replace("<button", '<button id="replay"')}<div class="grow"><div class="row">采集<div class="track grow"></div></div><div class="row">处理<div class="track blue grow"></div></div><input type="range" aria-label="回放时间" id="timeline" min="${300 - range * 60}" max="300" oninput="replay=false;at=+this.value;updateDiag()"></div></div></article></div>
<aside class="glass"><div class="task soft" style="flex:none"><img src="pcb.png" alt="视觉工站"></div><h2 class="row" style="justify-content:start">${icon("ai")} 诊断建议</h2><div id="advice"></div><div class="grow"></div>${btn("询问 AI 助手", "go(4)") + btn("导出报告 " + icon("arr"), "downloadReport()", "primary")}</aside></div>`;
}
function playLog() {
  if (at >= 300) at = 300 - range * 60;
  replay = !replay;
  updateDiag();
}
function updateDiag() {
  let aged = age(at) > 100;
  $("#age").textContent = age(at).toFixed(1);
  $("#moment").textContent = time(at);
  $("#timeline").value = at;
  $("#plot").innerHTML = chart();
  $("#replay").innerHTML = icon(replay ? "pause" : "play");
  $("#advice").innerHTML =
    '<div class="alert ' +
    (aged ? "" : "ok") +
    '">' +
    icon(aged ? "warn" : "check") +
    (aged ? "图像积压" : "运行正常") +
    '</div><p style="margin-top:14px">' +
    (aged ? "检查回调耗时和处理队列。" : "当前时间点未超过 100 ms 阈值。") +
    "</p>" +
    row("采集", "30 FPS") +
    row("处理", (aged ? "9.9" : "29.9") + " FPS");
}
function downloadReport() {
  let a = document.createElement("a");
  a.download = "RoboCore-CAM01-" + time(at).replaceAll(":", "") + ".txt";
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\ufeffRoboCore | 视觉工站 01 · 模拟诊断报告\nCAM-01 · " +
          time(at) +
          " · 最近 " +
          range +
          " 分钟\n图像年龄 " +
          age(at).toFixed(1) +
          " ms\n" +
          $("#advice").innerText +
          "\n仅供演示，未连接实际设备。",
      ],
      { type: "text/plain;charset=utf-8" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function render() {
  page = /^#[1-5]$/.test(location.hash) ? +location.hash.slice(1) : 1;
  document.title = titles[page - 1] + " · RoboCore Spatial";
  $("nav").innerHTML = titles
    .map(
      (t, i) =>
        '<a href="#' +
        (i + 1) +
        '" ' +
        (page === i + 1 ? 'class="on" aria-current="page"' : "") +
        ">" +
        icon(["home", "robot", "cam", "ai", "diag"][i]) +
        t +
        "</a>",
    )
    .join("");
  $("#head").innerHTML =
    ic("bell", "notice()", "通知").replace(
      "round",
      issue ? "round dot" : "round",
    ) + ic("profile", "info()", "使用说明");
  $("#mode").textContent = live ? "模拟模式" : "模拟 · 暂停";
  $("#app").innerHTML = [
    () => model(false),
    () => model(true),
    vision,
    assistant,
    diagnostics,
  ][page - 1]();
  if (page < 3) arm.mount($(".viewer"), page === 2, joint, xray);
  if (page === 3) showFrame();
  if (page === 4) {
    if (!chat.length) ask(issue ? "为什么画面有延迟？" : "工站状态如何？");
    else messages();
  }
  if (page === 5) updateDiag();
  refresh();
}
function refresh() {
  let v = val(step);
  all("[data-v]").forEach((e, i) => {
    e.textContent = v[i];
    e.parentNode.nextElementSibling.outerHTML = spark(i);
  });
  if (page == 1) {
    let p = (68 + Math.floor(step / 5)) % 101;
    $("#pct").textContent = p + "%";
    $("#prog").style.width = p + "%";
  }
}
setInterval(() => {
  if (live) {
    step++;
    refresh();
  }
}, 1000);
setInterval(() => {
  if (page == 3 && playing) {
    frame = (frame + 1) % 60;
    showFrame();
  }
  if (page == 5 && replay) {
    at = Math.min(300, at + (range / 5) * 2);
    if (at >= 300) replay = false;
    updateDiag();
  }
}, 160);
onhashchange = () => {
  replay = false;
  render();
  scrollTo(0, 0);
};
render();
