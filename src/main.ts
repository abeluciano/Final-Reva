import "./styles/main.css";
import { renderWebApp } from "./ui/web-app";

const root = document.querySelector<HTMLDivElement>("#app");

if (!root) {
  throw new Error("No se encontro el contenedor principal #app.");
}

renderWebApp(root);
