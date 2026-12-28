window.FoondieCharts = (() => {
  function prepareCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, rect.width * ratio);
    canvas.height = Math.max(1, rect.height * ratio);
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { context, width: rect.width, height: rect.height };
  }

  function drawMacroDonut(canvas, totals) {
    if (!canvas) return;
    const { context, width, height } = prepareCanvas(canvas);
    context.clearRect(0, 0, width, height);
    const values = [totals.protein, totals.carbs, totals.fat];
    const colours = ["#3f8cff", "#f6b63f", "#ef6d79"];
    const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.36;
    let start = -Math.PI / 2;
    if (total <= 0) {
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.strokeStyle = "#edf0f2";
      context.lineWidth = 18;
      context.stroke();
    } else {
      values.forEach((value, index) => {
        const angle = (Math.max(0, value) / total) * Math.PI * 2;
        context.beginPath();
        context.arc(cx, cy, radius, start, start + angle);
        context.strokeStyle = colours[index];
        context.lineWidth = 18;
        context.lineCap = "butt";
        context.stroke();
        start += angle;
      });
    }
    context.fillStyle = getComputedStyle(document.body).getPropertyValue("--text").trim() || "#18222d";
    context.textAlign = "center";
    context.font = "800 19px Segoe UI";
    context.fillText(Math.round(total) + " g", cx, cy + 7);
  }

  function drawLineChart(canvas, points, metric = "calories") {
    if (!canvas) return;
    const { context, width, height } = prepareCanvas(canvas);
    context.clearRect(0, 0, width, height);
    const pad = { top: 18, right: 12, bottom: 28, left: 42 };
    const chartWidth = width - pad.left - pad.right;
    const chartHeight = height - pad.top - pad.bottom;
    const values = points.map((point) => Number(point[metric]) || 0);
    const max = Math.max(...values, metric === "calories" ? 100 : 10) * 1.12;
    context.strokeStyle = getComputedStyle(document.body).getPropertyValue("--border").trim() || "#e5e9ed";
    context.fillStyle = getComputedStyle(document.body).getPropertyValue("--muted").trim() || "#75808a";
    context.lineWidth = 1;
    context.font = "11px Segoe UI";
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (chartHeight / 4) * i;
      context.beginPath();
      context.moveTo(pad.left, y);
      context.lineTo(width - pad.right, y);
      context.stroke();
      const label = Math.round(max - (max / 4) * i);
      context.fillText(String(label), 4, y + 4);
    }
    if (!points.length) return;
    context.beginPath();
    points.forEach((point, index) => {
      const x = points.length === 1 ? pad.left + chartWidth / 2 : pad.left + (chartWidth / (points.length - 1)) * index;
      const y = pad.top + chartHeight - (values[index] / max) * chartHeight;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.strokeStyle = metric === "calories" ? "#35b86b" : "#3f8cff";
    context.lineWidth = 3;
    context.stroke();
    points.forEach((point, index) => {
      const x = points.length === 1 ? pad.left + chartWidth / 2 : pad.left + (chartWidth / (points.length - 1)) * index;
      const y = pad.top + chartHeight - (values[index] / max) * chartHeight;
      context.beginPath();
      context.arc(x, y, 4, 0, Math.PI * 2);
      context.fillStyle = metric === "calories" ? "#35b86b" : "#3f8cff";
      context.fill();
    });
  }

  return { drawMacroDonut, drawLineChart };
})();
