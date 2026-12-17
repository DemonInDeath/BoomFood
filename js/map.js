// Vietinis žemėlapis. Gatves piešiame tik pasikeitus masteliui ar maršrutui.
const mapIcons = {
  home: '<path d="M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10"/>',
  shop: '<path d="M4 10v11h16V10M2 9l2-6h16l2 6a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2ZM10 21v-6h4v6"/>',
  bike: '<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="m5 17 4-8h7l-4 8H5m7 0L8 7H6m13 10-4-13h4"/>',
  fit: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/><circle cx="12" cy="12" r="3"/>',
  minus: '<path d="M5 12h14"/>',
  plus: icons.plus
};

function mapIcon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24">${mapIcons[name]}</svg>`;
}

function mapPanel() {
  return `<div class="city-map" id="cityMap">
    <canvas id="terrain" aria-label="${t("Vilniaus pristatymo maršrutas","Delivery route in Vilnius")}"></canvas>
    <div id="pins"></div>
    <div id="rider" hidden>${mapIcon("bike")}</div>
    <div class="map-tools">
      <button type="button" id="zoomIn" aria-label="${t("Priartinti","Zoom in")}">${mapIcon("plus")}</button>
      <button type="button" id="zoomOut" aria-label="${t("Atitolinti","Zoom out")}">${mapIcon("minus")}</button>
      <button type="button" id="fit" aria-label="${t("Rodyti visą maršrutą","Fit route")}">${mapIcon("fit")}</button>
    </div>
    <span id="mapDistance"></span>
    <a class="credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
  </div>`;
}

const shapes = {};
function drawCity(ctx, scale) {
  for (const [layer, path] of Object.entries(city.layers)) {
    if (!shapes[layer]) shapes[layer] = new Path2D(path);
  }

  function fill(name, colour) {
    ctx.fillStyle = colour;
    if (shapes[name]) ctx.fill(shapes[name]);
  }

  function stroke(name, colour, width) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width / scale;
    if (shapes[name]) ctx.stroke(shapes[name]);
  }

  fill("commercial", "#3c3630");
  fill("park", "#504c40");
  fill("water", "#786c60");
  stroke("river", "#786c60", 12 * scale);
  stroke("neris", "#786c60", 77 * scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const size = Math.min(1.7, Math.max(.68, scale * 7));
  if (scale > .08) stroke("road0", "#484039", size);
  stroke("road1", "#5b5149", 1.65 * size);
  stroke("road2", "#675d55", 2.8 * size);
  stroke("road3", "#82776b", 3.6 * size);
}

// Užrašus dedame tik ten, kur jie neuždengia vienas kito ar žymeklių.
function drawLabels(ctx, project, width, height, scale, reserved) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  function label(name, point, angle, colour) {
    const [x,y] = project(point);
    if (x < 15 || x > width-15 || y < 14 || y > height-20) return;
    const length = ctx.measureText(name).width / 2;
    const w = Math.abs(Math.cos(angle))*length + 9;
    const h = Math.abs(Math.sin(angle))*length + 10;
    if (x<w || x+w>width || y<h || y+h>height) return;
    if (reserved.some(([a,b,c,d]) => Math.abs(x-a)<w+c && Math.abs(y-b)<h+d)) return;
    reserved.push([x,y,w,h]);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.strokeStyle = "#302b27ee";
    ctx.lineWidth = 3;
    ctx.strokeText(name,0,0);
    ctx.fillStyle = colour;
    ctx.fillText(name,0,0);
    ctx.restore();
  }

  ctx.font = "700 12px Segoe UI, sans-serif";
  for (const [name, index] of Object.entries(districts)) {
    label(name.toUpperCase(),city.roads[index],0,"#fdfefe");
  }
  ctx.font = "500 11px Segoe UI, sans-serif";
  for (const [name,x,y,angle,kind,length] of city.labels) {
    if (length*scale < 65 || (kind < 2 && scale < .15)) continue;
    label(name,[x,y],angle*Math.PI/180,"#ece6de");
  }
}

function mountMap(route, onPick) {
  const panel = el("cityMap");
  const canvas = el("terrain");
  const ctx = canvas.getContext("2d");
  const rider = el("rider");
  let centre, scale, width, height;
  let drag = null;

  function project([x,y]) {
    return [(x-centre[0])*scale + width/2, (y-centre[1])*scale + height/2];
  }

  function fit() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const xs = route.path.map(p => p[0]);
    const ys = route.path.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.min(...ys), bottom = Math.max(...ys);
    scale = Math.min(.65, (width-125)/Math.max(1,right-left), (height-118)/Math.max(1,bottom-top));
    centre = [(left+right)/2 + 17/scale, (top+bottom)/2 - 5/scale];
    draw();
  }

  function draw() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.scale(ratio, ratio);
    ctx.save();
    const [ox,oy] = project([0,0]);
    ctx.translate(ox,oy);
    ctx.scale(scale,scale);
    drawCity(ctx, scale);
    ctx.restore();

    const points = route.path.map(project);
    const reserved = [[width-26,height/2,26,70],[74,24,74,24]];
    const pins = [];
    function pin(point, kind, text) {
      const [x,y] = project(point);
      reserved.push([x,y-16,23,26]);
      pins.push(`<span class="stop ${kind}" title="${safe(text)}" style="left:${x}px;top:${y}px">${mapIcon(kind)}</span>`);
    }
    for (const stop of route.stops) {
      pin(stop.point,"shop",restaurants.find(r => r.id === stop.id).name);
    }
    pin(route.path.at(-1), "home", route.district);
    el("pins").innerHTML = pins.join("");
    drawLabels(ctx, project, width, height, scale, reserved);

    const line = "M" + points.map(p => p.join(",")).join(" L");
    const road = new Path2D(line);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#211b17";
    ctx.lineWidth = 9;
    ctx.stroke(road);
    ctx.strokeStyle = "#ece6de";
    ctx.lineWidth = 5;
    ctx.stroke(road);
    rider.style.offsetPath = `path("${line}")`;
    el("mapDistance").textContent = distanceText(route.km);
  }

  function zoom(factor) {
    scale = Math.min(1.4, Math.max(.016, scale * factor));
    draw();
  }

  el("zoomIn").onclick = () => zoom(1.5);
  el("zoomOut").onclick = () => zoom(1/1.5);
  el("fit").onclick = fit;
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId);
    drag = {x:event.clientX, y:event.clientY, start:centre};
  };
  canvas.onpointermove = event => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx,dy) < 5) return;
    drag.moved = true;
    centre = [drag.start[0] - dx/scale, drag.start[1] - dy/scale];
    draw();
  };
  canvas.onpointerup = event => {
    if (drag && !drag.moved && onPick) {
      const x = centre[0] + (event.offsetX-width/2)/scale;
      const y = centre[1] + (event.offsetY-height/2)/scale;
      const index = nearestStreet([x,y]);
      if (distance([x,y], city.roads[index]) > 500) {
        notify(t("Pasirink tašką arčiau gatvės.", "Choose a point closer to a street."));
      } else {
        onPick(index);
      }
    }
    drag = null;
  };
  canvas.onpointercancel = () => drag = null;
  fit();
  const resize = new ResizeObserver(() => {
    if (!panel.isConnected) return resize.disconnect();
    if (canvas.clientWidth && (canvas.clientWidth !== width || canvas.clientHeight !== height)) fit();
  });
  resize.observe(canvas);

  return {
    setRoute(next, reset) {
      route = next;
      if (reset) fit();
      else draw();
    },
    move(fraction) {
      rider.hidden = fraction <= 0 || fraction >= 1;
      rider.style.offsetDistance = (fraction * 100) + "%";
    }
  };
}