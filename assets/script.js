document.addEventListener("DOMContentLoaded", () => {
    // 0. Sombra sutil en la barra de navegación al desplazarse
    const navbar = document.getElementById("navbar");
    if (navbar) {
        const actualizarNavbarScroll = () => {
            navbar.classList.toggle("scrolled", window.scrollY > 18);
        };
        actualizarNavbarScroll();
        window.addEventListener("scroll", actualizarNavbarScroll, { passive: true });
    }

    // Menú móvil
    const navToggle = document.getElementById("navToggle");
    const navLinks = document.querySelector(".nav-links");

    if (navToggle && navLinks) {
        navToggle.addEventListener("click", () => {
            const abierto = navLinks.classList.toggle("abierto");
            navToggle.setAttribute("aria-expanded", abierto ? "true" : "false");
            navToggle.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
        });

        navLinks.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
                navLinks.classList.remove("abierto");
                navToggle.setAttribute("aria-expanded", "false");
                navToggle.setAttribute("aria-label", "Abrir menú");
            });
        });
    }

    // Aparición progresiva de las secciones
    const elementosReveal = document.querySelectorAll(
        ".section-header, .historia-destacada, .card-filosofia, .product, .carrusel-contenedor"
    );
    elementosReveal.forEach((elemento) => elemento.classList.add("reveal"));

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entradas) => {
            entradas.forEach((entrada) => {
                if (entrada.isIntersecting) {
                    entrada.target.classList.add("visible");
                    observer.unobserve(entrada.target);
                }
            });
        }, { threshold: 0.12 });

        elementosReveal.forEach((elemento) => observer.observe(elemento));
    } else {
        elementosReveal.forEach((elemento) => elemento.classList.add("visible"));
    }

    // Actualiza el estado activo del menú al desplazarse
    const secciones = document.querySelectorAll("header[id], section[id]");
    if ("IntersectionObserver" in window && navLinks) {
        const navObserver = new IntersectionObserver((entradas) => {
            entradas.forEach((entrada) => {
                if (entrada.isIntersecting) {
                    navLinks.querySelectorAll("a").forEach((link) => {
                        link.classList.toggle("activo", link.getAttribute("href") === `#${entrada.target.id}`);
                    });
                }
            });
        }, { rootMargin: "-35% 0px -55%", threshold: 0 });

        secciones.forEach((seccion) => navObserver.observe(seccion));
    }

    // 1. Controles personalizados del video y portada segura
    const video = document.getElementById("miVideo");
    const btnPlayPause = document.getElementById("btnPlayPause");
    const btnSilenciar = document.getElementById("btnSilenciar");

    if (video) {
        video.style.backgroundColor = "transparent";

        video.addEventListener("error", () => {
            video.style.display = "none";
        });

        if (btnPlayPause && btnSilenciar) {
            const labelPlay = btnPlayPause.querySelector("span");
            const labelMute = btnSilenciar.querySelector("span");

            const sincronizarEstadoPlay = () => {
                if (labelPlay) {
                    labelPlay.textContent = video.paused ? "Reproducir" : "Pausar";
                }
            };

            video.addEventListener("play", sincronizarEstadoPlay);
            video.addEventListener("pause", sincronizarEstadoPlay);

            btnPlayPause.addEventListener("click", () => {
                if (video.paused) {
                    video.play();
                } else {
                    video.pause();
                }
            });

            btnSilenciar.addEventListener("click", () => {
                video.muted = !video.muted;
                if (labelMute) {
                    labelMute.textContent = video.muted ? "Activar sonido" : "Silenciar sonido";
                }
            });
        }
    }

    // 2. Carrusel de fotografías con deslizamiento continuo, fluido y automático
    const pista = document.getElementById("carruselPista");
    const ventanaCarrusel = document.getElementById("carruselVentana");
    const slidesOriginales = pista ? Array.from(pista.querySelectorAll(".carrusel-slide")) : [];
    const btnPrev = document.getElementById("btnSlidePrev");
    const btnNext = document.getElementById("btnSlideNext");
    const indicadoresContenedor = document.getElementById("carruselIndicadores");
    const contadorCarrusel = document.getElementById("carruselContador");
    const btnCarruselAuto = document.getElementById("btnCarruselAuto");
    const carruselContenedor = document.getElementById("carruselFotografias");
    const VELOCIDAD_PX_SEG = 52;
    const prefiereMovimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let offset = 0;
    let anchoCiclo = 0;
    let posicionesSlides = [];
    let indiceActual = 0;
    let pausadoManual = prefiereMovimientoReducido;
    let pausadoHover = false;
    let arrastrando = false;
    let seMovioArrastre = false;
    let ignorarClickHasta = 0;
    let animacionSalto = null;
    let ultimoTiempo = null;

    if (pista && slidesOriginales.length > 0 && indicadoresContenedor) {
        // Duplica las diapositivas para lograr un bucle horizontal continuo sin cortes
        const clones = slidesOriginales.map((slide) => {
            const clon = slide.cloneNode(true);
            clon.setAttribute("aria-hidden", "true");
            return clon;
        });
        clones.forEach((clon) => pista.appendChild(clon));
        const primerClon = clones[0];

        slidesOriginales.forEach((_, i) => {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.className = "carrusel-dot" + (i === 0 ? " activo" : "");
            dot.setAttribute("aria-label", `Ir a fotografía ${i + 1}`);
            dot.addEventListener("click", () => deslizarHaciaIndice(i, 0));
            indicadoresContenedor.appendChild(dot);
        });

        const dots = Array.from(indicadoresContenedor.querySelectorAll(".carrusel-dot"));

        function medirPista() {
            const inicio = slidesOriginales[0].offsetLeft;
            anchoCiclo = primerClon.offsetLeft - inicio;
            posicionesSlides = slidesOriginales.map((slide) => slide.offsetLeft - inicio);
            offset = normalizarOffset(offset);
            renderizarPista();
        }

        function normalizarOffset(valor) {
            if (anchoCiclo <= 0) return 0;
            return ((valor % anchoCiclo) + anchoCiclo) % anchoCiclo;
        }

        function actualizarIndicadores() {
            if (posicionesSlides.length === 0 || anchoCiclo <= 0) return;
            let nuevoIndice = 0;
            let mejorDistancia = Infinity;

            for (let i = 0; i < posicionesSlides.length; i++) {
                const pos = posicionesSlides[i];
                const dist = Math.min(
                    Math.abs(offset - pos),
                    Math.abs(offset - (pos + anchoCiclo)),
                    Math.abs(offset + anchoCiclo - pos)
                );
                if (dist < mejorDistancia) {
                    mejorDistancia = dist;
                    nuevoIndice = i;
                }
            }

            if (nuevoIndice !== indiceActual) {
                indiceActual = nuevoIndice;
                dots.forEach((dot, idx) => {
                    dot.classList.toggle("activo", idx === indiceActual);
                });
            }
            if (contadorCarrusel) {
                const actual = String(indiceActual + 1).padStart(2, "0");
                const total = String(slidesOriginales.length).padStart(2, "0");
                contadorCarrusel.textContent = `${actual} / ${total}`;
            }
        }

        function renderizarPista() {
            pista.style.transform = `translate3d(-${offset}px, 0, 0)`;
            actualizarIndicadores();
        }

        function actualizarBotonAuto() {
            if (!btnCarruselAuto) return;
            const label = btnCarruselAuto.querySelector("span:last-child");
            btnCarruselAuto.setAttribute("aria-pressed", pausadoManual ? "true" : "false");
            btnCarruselAuto.setAttribute(
                "aria-label",
                pausadoManual ? "Reanudar deslizamiento automático" : "Pausar deslizamiento automático"
            );
            if (label) {
                label.textContent = pausadoManual ? "Pausado" : "Automático";
            }
        }

        function deslizarHaciaIndice(objetivoIndice, direccion = 0) {
            if (posicionesSlides.length === 0 || anchoCiclo <= 0) return;
            const total = slidesOriginales.length;
            const idxNormalizado = ((objetivoIndice % total) + total) % total;
            const objetivoOffset = posicionesSlides[idxNormalizado];
            let delta = objetivoOffset - offset;

            if (direccion > 0 && delta <= 10) {
                delta += anchoCiclo;
            } else if (direccion < 0 && delta >= -10) {
                delta -= anchoCiclo;
            } else if (direccion === 0) {
                if (delta > anchoCiclo / 2) delta -= anchoCiclo;
                if (delta < -anchoCiclo / 2) delta += anchoCiclo;
            }

            animacionSalto = {
                inicio: offset,
                delta,
                t0: performance.now(),
                duracion: 500
            };
        }

        function animarCarrusel(ahora) {
            if (ultimoTiempo === null) {
                ultimoTiempo = ahora;
            }
            const dt = Math.min((ahora - ultimoTiempo) / 1000, 0.05);
            ultimoTiempo = ahora;

            if (animacionSalto) {
                const progreso = Math.min((ahora - animacionSalto.t0) / animacionSalto.duracion, 1);
                const ease = 1 - Math.pow(1 - progreso, 3);
                offset = normalizarOffset(animacionSalto.inicio + animacionSalto.delta * ease);
                renderizarPista();
                if (progreso >= 1) {
                    animacionSalto = null;
                }
            } else {
                const modalAbierto = document.getElementById("lightboxModal")?.classList.contains("abierto");
                if (!pausadoManual && !pausadoHover && !arrastrando && !document.hidden && !modalAbierto && anchoCiclo > 0) {
                    offset = normalizarOffset(offset + VELOCIDAD_PX_SEG * dt);
                    renderizarPista();
                }
            }

            requestAnimationFrame(animarCarrusel);
        }

        medirPista();
        actualizarBotonAuto();
        window.addEventListener("resize", medirPista);
        window.addEventListener("load", medirPista);
        requestAnimationFrame(animarCarrusel);

        if (btnPrev) {
            btnPrev.addEventListener("click", () => deslizarHaciaIndice(indiceActual - 1, -1));
        }

        if (btnNext) {
            btnNext.addEventListener("click", () => deslizarHaciaIndice(indiceActual + 1, 1));
        }

        if (btnCarruselAuto) {
            btnCarruselAuto.addEventListener("click", () => {
                pausadoManual = !pausadoManual;
                actualizarBotonAuto();
            });
        }

        if (carruselContenedor) {
            carruselContenedor.addEventListener("mouseenter", () => {
                pausadoHover = true;
            });
            carruselContenedor.addEventListener("mouseleave", () => {
                pausadoHover = false;
            });
            carruselContenedor.addEventListener("keydown", (e) => {
                if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    deslizarHaciaIndice(indiceActual - 1, -1);
                } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    deslizarHaciaIndice(indiceActual + 1, 1);
                }
            });
        }

        // Arrastre con mouse o dedo sobre la pista
        if (ventanaCarrusel) {
            let startX = 0;
            let startOffset = 0;

            ventanaCarrusel.addEventListener("pointerdown", (e) => {
                if (e.button !== 0 && e.pointerType === "mouse") return;
                arrastrando = true;
                seMovioArrastre = false;
                animacionSalto = null;
                startX = e.clientX;
                startOffset = offset;
                ventanaCarrusel.classList.add("arrastrando");
            });

            window.addEventListener("pointermove", (e) => {
                if (!arrastrando) return;
                const dx = e.clientX - startX;
                if (Math.abs(dx) > 6) {
                    seMovioArrastre = true;
                }
                if (seMovioArrastre) {
                    offset = normalizarOffset(startOffset - dx);
                    renderizarPista();
                }
            });

            const finalizarArrastre = () => {
                if (!arrastrando) return;
                arrastrando = false;
                ventanaCarrusel.classList.remove("arrastrando");
                if (seMovioArrastre) {
                    ignorarClickHasta = Date.now() + 140;
                }
            };

            window.addEventListener("pointerup", finalizarArrastre);
            window.addEventListener("pointercancel", finalizarArrastre);
        }
    }

    // 3. Buscador en tiempo real + Filtros por categoría
    const inputBuscar = document.getElementById("inputBuscar");
    const btnBuscar = document.getElementById("btnBuscar");
    const tarjetasProductos = document.querySelectorAll(".product");
    const mensajeSinResultados = document.getElementById("mensajeSinResultados");
    const contadorResultados = document.getElementById("contadorResultados");
    const botonesCategoria = document.querySelectorAll(".filtro-pill");
    let categoriaActiva = "todas";

    function filtrarProductos() {
        const texto = inputBuscar ? inputBuscar.value.toLowerCase().trim() : "";
        let visibles = 0;

        tarjetasProductos.forEach((tarjeta) => {
            const titulo = tarjeta.querySelector("h3").textContent.toLowerCase();
            const desc = tarjeta.querySelector(".desc").textContent.toLowerCase();
            const categoria = (tarjeta.dataset.categoria || "").toLowerCase();

            const coincideTexto = !texto || titulo.includes(texto) || desc.includes(texto) || categoria.includes(texto);
            const coincideCategoria = categoriaActiva === "todas" || categoria === categoriaActiva.toLowerCase();

            if (coincideTexto && coincideCategoria) {
                tarjeta.style.display = "flex";
                visibles++;
            } else {
                tarjeta.style.display = "none";
            }
        });

        if (mensajeSinResultados) {
            mensajeSinResultados.style.display = visibles === 0 ? "block" : "none";
        }
        if (contadorResultados) {
            contadorResultados.textContent = visibles === 1 ? "1 pieza disponible" : `${visibles} piezas disponibles`;
        }
    }

    botonesCategoria.forEach((boton) => {
        boton.addEventListener("click", () => {
            botonesCategoria.forEach((b) => b.classList.remove("activo"));
            boton.classList.add("activo");
            categoriaActiva = boton.dataset.categoria || "todas";
            filtrarProductos();
        });
    });

    if (inputBuscar) {
        inputBuscar.addEventListener("input", filtrarProductos);
    }
    if (btnBuscar) {
        btnBuscar.addEventListener("click", () => {
            filtrarProductos();
            document.getElementById("productos-destacados").scrollIntoView({ behavior: "smooth" });
        });
    }

    // 4. Lightbox para ampliar fotografías de productos y galería
    const lightbox = document.getElementById("lightboxModal");
    const lightboxImg = document.getElementById("lightboxImagen");
    const lightboxTexto = document.getElementById("lightboxTexto");
    const btnCerrarLightbox = document.getElementById("btnCerrarLightbox");

    function abrirLightbox(src, alt, texto) {
        if (!lightbox || !lightboxImg) return;
        lightboxImg.src = src;
        lightboxImg.alt = alt || "";
        if (lightboxTexto) {
            lightboxTexto.textContent = texto || alt || "";
        }
        lightbox.classList.add("abierto");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    }

    function cerrarLightbox() {
        if (!lightbox || !lightbox.classList.contains("abierto")) return;
        lightbox.classList.remove("abierto");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
    }

    document.querySelectorAll(".btn-zoom").forEach((btn) => {
        btn.addEventListener("click", () => {
            const tarjeta = btn.closest(".product");
            if (!tarjeta) return;
            const img = tarjeta.querySelector("img");
            const titulo = tarjeta.querySelector("h3")?.textContent || "";
            const desc = tarjeta.querySelector(".desc")?.textContent || "";
            if (img) {
                abrirLightbox(img.src, img.alt, `${titulo} — ${desc}`);
            }
        });
    });

    document.querySelectorAll(".carrusel-slide").forEach((slide) => {
        const media = slide.querySelector(".carrusel-media");
        const img = slide.querySelector("img");
        const caption = slide.querySelector(".carrusel-caption p");
        if (media && img) {
            media.addEventListener("click", () => {
                if (Date.now() < ignorarClickHasta) return;
                abrirLightbox(img.src, img.alt, caption ? caption.textContent : img.alt);
            });
        }
    });

    if (btnCerrarLightbox) {
        btnCerrarLightbox.addEventListener("click", cerrarLightbox);
    }
    if (lightbox) {
        lightbox.addEventListener("click", (e) => {
            if (e.target === lightbox) {
                cerrarLightbox();
            }
        });
    }

    // 5. Carrito de compras y cierre por WhatsApp
    // IMPORTANTE: Cambia este número por el WhatsApp real de Terra Vida (con código de país 57)
    const TELEFONO_WHATSAPP = "573208310737";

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
        drawerCarrito.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    }

    function cerrarCarrito() {
        drawerCarrito.classList.remove("abierto");
        overlayCarrito.classList.remove("activo");
        drawerCarrito.setAttribute("aria-hidden", "true");
        if (!lightbox || !lightbox.classList.contains("abierto")) {
            document.body.style.overflow = "";
        }
    }

    btnAbrirCarrito.addEventListener("click", abrirCarrito);
    btnCerrarCarrito.addEventListener("click", cerrarCarrito);
    overlayCarrito.addEventListener("click", cerrarCarrito);
    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape") {
            cerrarLightbox();
            cerrarCarrito();
            if (navLinks) {
                navLinks.classList.remove("abierto");
                if (navToggle) navToggle.setAttribute("aria-expanded", "false");
            }
        }
    });

    let toastTimer;
    function mostrarToast(mensaje) {
        toast.textContent = mensaje;
        toast.classList.add("mostrar");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove("mostrar"), 2400);
    }

    function formatearPesos(valor) {
        return "$" + valor.toLocaleString("es-CO") + " COP";
    }

    const HTML_CARRITO_VACIO = `
        <div class="carrito-vacio-wrap">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            <p class="carrito-vacio">Aún no has agregado piezas a tu carrito.</p>
        </div>
    `;

    function actualizarVistaCarrito() {
        const totalUnidades = carrito.reduce((acc, item) => acc + item.cantidad, 0);
        contadorCarrito.textContent = totalUnidades;

        if (carrito.length === 0) {
            itemsCarritoContenedor.innerHTML = HTML_CARRITO_VACIO;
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
                    <img class="item-thumb" src="${item.imagen}" alt="${item.nombre}">
                    <div class="item-detalle">
                        <strong>${item.nombre}</strong>
                        <p class="item-precio-unit">${formatearPesos(item.precio)} c/u</p>
                    </div>
                    <div class="item-controles">
                        <button type="button" aria-label="Reducir cantidad" onclick="cambiarCantidad(${index}, -1)">-</button>
                        <span>${item.cantidad}</span>
                        <button type="button" aria-label="Aumentar cantidad" onclick="cambiarCantidad(${index}, 1)">+</button>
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
            const tarjeta = e.currentTarget.closest(".product");
            const nombre = tarjeta.dataset.nombre;
            const precio = parseInt(tarjeta.dataset.precio, 10);
            const imagen = tarjeta.querySelector("img")?.getAttribute("src") || "";
            const labelSpan = boton.querySelector("span");
            const textoOriginal = labelSpan ? labelSpan.textContent : boton.textContent;

            const existente = carrito.find((item) => item.nombre === nombre);
            if (existente) {
                existente.cantidad++;
            } else {
                carrito.push({ nombre, precio, imagen, cantidad: 1 });
            }

            actualizarVistaCarrito();
            mostrarToast(`"${nombre}" agregado al carrito`);
            if (labelSpan) {
                labelSpan.textContent = "Agregado ✓";
            } else {
                boton.textContent = "Agregado ✓";
            }
            boton.classList.add("agregado");
            setTimeout(() => {
                if (labelSpan) {
                    labelSpan.textContent = textoOriginal;
                } else {
                    boton.textContent = textoOriginal;
                }
                boton.classList.remove("agregado");
            }, 1200);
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
