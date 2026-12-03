document.addEventListener("DOMContentLoaded", () => {
    // 1. Controles personalizados del video y portada segura
    const video = document.getElementById("miVideo");
    const btnPlayPause = document.getElementById("btnPlayPause");
    const btnSilenciar = document.getElementById("btnSilenciar");

    if (video) {
        // Si el poster no existe o tarda en cargar, dejamos el video transparente para ver la portada con los colores de marca
        video.style.backgroundColor = "transparent";

        video.addEventListener("error", () => {
            video.style.display = "none";
        });

        if (btnPlayPause && btnSilenciar) {
            btnPlayPause.addEventListener("click", () => {
                if (video.paused) {
                    video.play();
                } else {
                    video.pause();
                }
            });

            btnSilenciar.addEventListener("click", () => {
                video.muted = !video.muted;
                btnSilenciar.textContent = video.muted ? "Activar sonido" : "Silenciar sonido";
            });
        }
    }

    // 2. Carrusel de fotografías
    const pista = document.getElementById("carruselPista");
    const slides = pista ? Array.from(pista.querySelectorAll(".carrusel-slide")) : [];
    const btnPrev = document.getElementById("btnSlidePrev");
    const btnNext = document.getElementById("btnSlideNext");
    const indicadoresContenedor = document.getElementById("carruselIndicadores");
    let indiceActual = 0;

    if (pista && slides.length > 0 && indicadoresContenedor) {
        slides.forEach((_, i) => {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.className = "carrusel-dot" + (i === 0 ? " activo" : "");
            dot.setAttribute("aria-label", `Ir a fotografía ${i + 1}`);
            dot.addEventListener("click", () => irASlide(i));
            indicadoresContenedor.appendChild(dot);
        });

        const dots = Array.from(indicadoresContenedor.querySelectorAll(".carrusel-dot"));

        function irASlide(nuevoIndice) {
            indiceActual = (nuevoIndice + slides.length) % slides.length;
            pista.style.transform = `translateX(-${indiceActual * 100}%)`;
            dots.forEach((dot, idx) => {
                dot.classList.toggle("activo", idx === indiceActual);
            });
        }

        if (btnPrev) {
            btnPrev.addEventListener("click", () => irASlide(indiceActual - 1));
        }

        if (btnNext) {
            btnNext.addEventListener("click", () => irASlide(indiceActual + 1));
        }

        // Soporte para deslizar con el dedo en móviles
        let touchStartX = 0;
        pista.addEventListener("touchstart", (e) => {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        pista.addEventListener("touchend", (e) => {
            const touchEndX = e.changedTouches[0].screenX;
            const diferencia = touchStartX - touchEndX;
            if (Math.abs(diferencia) > 45) {
                irASlide(diferencia > 0 ? indiceActual + 1 : indiceActual - 1);
            }
        }, { passive: true });
    }

    // 3. Buscador en tiempo real
    const inputBuscar = document.getElementById("inputBuscar");
    const btnBuscar = document.getElementById("btnBuscar");
    const tarjetasProductos = document.querySelectorAll(".product");
    const mensajeSinResultados = document.getElementById("mensajeSinResultados");

    function filtrarProductos() {
        const texto = inputBuscar.value.toLowerCase().trim();
        let visibles = 0;

        tarjetasProductos.forEach((tarjeta) => {
            const titulo = tarjeta.querySelector("h3").textContent.toLowerCase();
            const desc = tarjeta.querySelector(".desc").textContent.toLowerCase();

            if (titulo.includes(texto) || desc.includes(texto)) {
                tarjeta.style.display = "flex";
                visibles++;
            } else {
                tarjeta.style.display = "none";
            }
        });

        mensajeSinResultados.style.display = visibles === 0 ? "block" : "none";
    }

    inputBuscar.addEventListener("input", filtrarProductos);
    btnBuscar.addEventListener("click", () => {
        filtrarProductos();
        document.getElementById("productos-destacados").scrollIntoView({ behavior: "smooth" });
    });

    // 4. Carrito de compras y cierre por WhatsApp
    // IMPORTANTE: Cambia este número por el WhatsApp real de Terra Vida (con código de país 57)
    const TELEFONO_WHATSAPP = "573000000000";

    let carrito = [];
    const btnAbrirCarrito = document.getElementById("btnAbrirCarrito");
    const btnCerrarCarrito = document.getElementById("btnCerrarCarrito");
    const drawerCarrito = document.getElementById("drawerCarrito");
    const overlayCarrito = document.getElementById("overlayCarrito");
    const itemsCarritoContenedor = document.getElementById("itemsCarrito");
    const contadorCarrito = document.getElementById("contadorCarrito");
    const totalCarrito = document.getElementById("totalCarrito");
    const toast = document.getElementById("toastNotificacion");

    function abrirCarrito() {
        drawerCarrito.classList.add("abierto");
        overlayCarrito.classList.add("activo");
    }

    function cerrarCarrito() {
        drawerCarrito.classList.remove("abierto");
        overlayCarrito.classList.remove("activo");
    }

    btnAbrirCarrito.addEventListener("click", abrirCarrito);
    btnCerrarCarrito.addEventListener("click", cerrarCarrito);
    overlayCarrito.addEventListener("click", cerrarCarrito);

    function mostrarToast(mensaje) {
        toast.textContent = mensaje;
        toast.classList.add("mostrar");
        setTimeout(() => toast.classList.remove("mostrar"), 2200);
    }

    function formatearPesos(valor) {
        return "$" + valor.toLocaleString("es-CO") + " COP";
    }

    function actualizarVistaCarrito() {
        const totalUnidades = carrito.reduce((acc, item) => acc + item.cantidad, 0);
        contadorCarrito.textContent = totalUnidades;

        if (carrito.length === 0) {
            itemsCarritoContenedor.innerHTML = '<p class="carrito-vacio">Aún no has agregado piezas a tu carrito.</p>';
            totalCarrito.textContent = "$0 COP";
            return;
        }

        let html = "";
        let sumaTotal = 0;

        carrito.forEach((item, index) => {
            const subtotal = item.precio * item.cantidad;
            sumaTotal += subtotal;
            html += `
                <div class="item-carrito">
                    <div>
                        <strong>${item.nombre}</strong>
                        <p style="font-size: 0.85rem; color: #564C46;">${formatearPesos(item.precio)} c/u</p>
                    </div>
                    <div class="item-controles">
                        <button type="button" onclick="cambiarCantidad(${index}, -1)">-</button>
                        <span>${item.cantidad}</span>
                        <button type="button" onclick="cambiarCantidad(${index}, 1)">+</button>
                    </div>
                </div>
            `;
        });

        itemsCarritoContenedor.innerHTML = html;
        totalCarrito.textContent = formatearPesos(sumaTotal);
    }

    window.cambiarCantidad = function (index, delta) {
        carrito[index].cantidad += delta;
        if (carrito[index].cantidad <= 0) {
            carrito.splice(index, 1);
        }
        actualizarVistaCarrito();
    };

    document.querySelectorAll(".btn-agregar").forEach((boton) => {
        boton.addEventListener("click", (e) => {
            const tarjeta = e.target.closest(".product");
            const nombre = tarjeta.dataset.nombre;
            const precio = parseInt(tarjeta.dataset.precio, 10);

            const existente = carrito.find((item) => item.nombre === nombre);
            if (existente) {
                existente.cantidad++;
            } else {
                carrito.push({ nombre, precio, cantidad: 1 });
            }

            actualizarVistaCarrito();
            mostrarToast(`"${nombre}" agregado al carrito`);
        });
    });

    // Finalizar pedido por WhatsApp
    document.getElementById("btnFinalizarWhatsapp").addEventListener("click", () => {
        if (carrito.length === 0) {
            mostrarToast("Agrega al menos una pieza antes de pedir");
            return;
        }

        const cliente = document.getElementById("nombreCliente").value.trim() || "Cliente Web";
        const ciudad = document.getElementById("ciudadCliente").value.trim() || "No especificada";

        let mensaje = `Hola *Terra Vida*, me gustaría hacer el siguiente pedido artesanal:\n\n`;
        let total = 0;

        carrito.forEach((item) => {
            const sub = item.precio * item.cantidad;
            total += sub;
            mensaje += `• ${item.cantidad}x ${item.nombre} (${formatearPesos(sub)})\n`;
        });

        mensaje += `\n*Total estimado:* ${formatearPesos(total)}\n`;
        mensaje += `*Nombre:* ${cliente}\n`;
        mensaje += `*Ciudad:* ${ciudad}`;

        const urlWhatsapp = `https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
        window.open(urlWhatsapp, "_blank");
    });
});