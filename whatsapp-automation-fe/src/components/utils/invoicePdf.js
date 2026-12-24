// src/utils/invoicePdf.js  -  menu jaisa invoice: PDF share + print
// Install: npm install jspdf
import { jsPDF } from "jspdf";

const W = 1240;
const MIN_H = 1754; // A4 ratio
const PAD = 96;
const BG = "#f5f2ec";
const TEAL = "#2a9d8f";
const NAVY = "#262a44";
const GREY = "#7b7b80";
const SANS = "Montserrat, 'Segoe UI', Arial, sans-serif";

// Menu page dine-in order ko "Dine-in - Table 5" address me bhejta hai
export const splitPlace = (o) => {
  const raw = String(o?.deliveryAddress || "").trim();
  const dineIn = raw.match(/^Dine-in\s*-\s*Table\s*(.+)$/i);
  if (dineIn) return { table: dineIn[1], address: "" };
  return { table: o?.tableNumber ? String(o.tableNumber) : "", address: raw };
};

const phoneDigits = (o) => String(o.contact?.phone || "").replace(/\D/g, "");
const customer = (o) => o.customerName || o.contact?.name || "Customer";
const business = () => localStorage.getItem("businessName") || "My Business";

// Lamba text kai lines me todta hai
const wrap = (ctx, text, max) => {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= max) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    while (ctx.measureText(line).width > max && line.length > 1) {
      let n = line.length - 1;
      while (n > 1 && ctx.measureText(line.slice(0, n)).width > max) n--;
      lines.push(line.slice(0, n));
      line = line.slice(n);
    }
  }
  if (line) lines.push(line);
  return lines;
};

// height pata karne ke liye pehle ek baar draw, phir asli draw
function draw(ctx, o) {
  let y = 170;
  const write = (text, x, top, font, color, align = "left") => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(text, x, top);
  };
  const block = (text, font, color, lineHeight, max = W - PAD * 2) => {
    ctx.font = font;
    for (const l of wrap(ctx, text, max)) {
      write(l, PAD, y, font, color);
      y += lineHeight;
    }
  };
  const rule = () => {
    ctx.fillStyle = TEAL;
    ctx.fillRect(PAD, y, W - PAD * 2, 3);
  };
  const heading = (text) => {
    write(text, PAD, y, `800 54px ${SANS}`, TEAL);
    y += 24;
    rule();
    y += 64;
  };

  // Header
  write("INVOICE", W / 2, y, "110px Georgia, 'Times New Roman', serif", NAVY, "center");
  y += 70;
  ctx.font = `italic 700 46px ${SANS}`;
  for (const l of wrap(ctx, business(), W - 420)) {
    write(l, W / 2, y, `italic 700 46px ${SANS}`, TEAL, "center");
    y += 54;
  }

  // Cup icon sirf restaurant ke liye
  if (localStorage.getItem("businessType") === "RESTAURANT") {
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.strokeRect(W - 240, 150, 100, 80);
    ctx.beginPath();
    ctx.arc(W - 140, 188, 26, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    for (const x of [W - 218, W - 190, W - 162]) {
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.bezierCurveTo(x - 16, 108, x + 16, 98, x, 76);
      ctx.stroke();
    }
  }

  // Order + customer
  const { table, address } = splitPlace(o);
  y += 50;
  write(`Order ${o.orderNumber}`, PAD, y, `800 32px ${SANS}`, NAVY);
  write(new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
    W - PAD, y, `600 28px ${SANS}`, GREY, "right");
  y += 46;
  block(customer(o), `700 30px ${SANS}`, NAVY, 40);
  if (phoneDigits(o)) block(`+${phoneDigits(o)}`, `500 28px ${SANS}`, GREY, 38);
  if (table) y += 12;
  if (table) block(`Table: ${table}`, `800 36px ${SANS}`, TEAL, 50);
  if (address) block(`Address: ${address}`, `500 28px ${SANS}`, GREY, 38);

  // Items
  y += 60;
  heading("ITEMS");
  for (const i of o.items) {
    ctx.font = `800 38px ${SANS}`;
    const names = wrap(ctx, `${i.productName} x ${i.quantity}`, W - PAD * 2 - 250);
    write(`₹${i.quantity * i.price}`, W - PAD, y, `800 36px ${SANS}`, NAVY, "right");
    for (const l of names) {
      write(l, PAD, y, `800 38px ${SANS}`, NAVY);
      y += 44;
    }
    const desc = i.description || i.product?.description;
    if (desc) block(desc, `500 25px ${SANS}`, GREY, 32, W - PAD * 2 - 250);
    y += 34;
  }

  // Total
  rule();
  y += 70;
  write("TOTAL", PAD, y, `800 50px ${SANS}`, TEAL);
  write(`₹${o.totalAmount}`, W - PAD, y, `800 54px ${SANS}`, NAVY, "right");
  y += 64;
  block(`Payment: ${o.paymentStatus || "-"}${o.paymentMethod ? ` (${o.paymentMethod})` : ""}`,
    `600 28px ${SANS}`, GREY, 40);
  if (o.note) block(`Note: ${o.note}`, `500 28px ${SANS}`, GREY, 38);

  y += 70;
  write("Thank you! Visit again.", W / 2, y, `italic 700 34px ${SANS}`, TEAL, "center");
  return y + 90;
}

// Canvas use kiya hai taaki ₹ aur Hindi naam sahi dikhe
export function renderInvoice(o) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = MIN_H;
  const height = Math.max(MIN_H, draw(canvas.getContext("2d"), o));
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, height);
  draw(ctx, o);
  return canvas;
}

export function printInvoice(o) {
  const w = window.open("", "_blank", "width=480,height=700");
  if (!w) return false;
  w.document.write(`<title>Invoice</title>
    <style>@page{margin:0}body{margin:0;text-align:center}
    img{max-width:100%;max-height:100vh;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>
    <img src="${renderInvoice(o).toDataURL("image/png")}" onload="focus();print()">`);
  w.document.close();
  return true;
}

// Return: "shared" | "cancelled" | "downloaded"
export async function shareInvoice(o) {
  const canvas = renderInvoice(o);
  const size = [595, (595 * canvas.height) / canvas.width];
  const pdf = new jsPDF({ unit: "pt", format: size });
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, ...size);

  const name = `Invoice-${String(o.orderNumber).replace(/[^\w-]/g, "")}.pdf`;
  const text = `${business()} - Invoice ${o.orderNumber}, Total ₹${o.totalAmount}`;
  const file = new File([pdf.output("blob")], name, { type: "application/pdf" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return "shared";
    } catch (e) {
      if (e.name === "AbortError") return "cancelled";
    }
  }

  // Desktop fallback: PDF download + customer ki WhatsApp chat
  pdf.save(name);
  if (phoneDigits(o)) {
    window.open(`https://wa.me/${phoneDigits(o)}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }
  return "downloaded";
}