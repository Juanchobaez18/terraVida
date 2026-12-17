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

    // 2. Carrusel editorial con escenario central, miniaturas de todas las fotos y deslizamiento automático
    const pista = document.getElementById("carruselPista");
    const ventanaCarrusel = document.getElementById("carruselVentana");
    const slidesOriginales = pista ? Array.from(pista.querySelectorAll(".carrusel-slide")) : [];
    const btnPrev = document.getElementById("btnSlidePrev");
    const btnNext = document.getElementById("btnSlideNext");
    const contadorCarrusel = document.getElementById("carruselContador");
    const barraProgreso = document.getElementById("carruselProgreso");
    const spotlightEtiqueta = document.getElementById("carruselEtiqueta");
    const spotlightDesc = document.getElementById("carruselDescripcion");
    const btnCarruselZoom = document.getElementById("btnCarruselZoom");
    const btnCarruselAuto = document.getElementById("btnCarruselAuto");
    const miniaturasContenedor = document.getElementById("carruselMiniaturas");
    const carruselContenedor = document.getElementById("carruselFotografias");
    const AUTOPLAY_MS = 3800;
    const prefiereMovimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let pausarCarrusel = () => {};
    let reanudarCarrusel = () => {};
    let domIndex = 0;
    let indiceReal = 0;
    let carruselTimer = null;
    let pausadoManual = prefiereMovimientoReducido;
    let pausadoHover = false;
    let arrastrando = false;
    let seMovioArrastre = false;
    let ignorarClickHasta = 0;
    let translateActual = 0;

    if (pista && ventanaCarrusel && slidesOriginales.length > 0) {
        const total = slidesOriginales.length;

        const crearClones = () => slidesOriginales.map((slide) => {
            const clon = slide.cloneNode(true);
            clon.setAttribute("aria-hidden", "true");
            return clon;
        });

        const clonesAntes = crearClones();
        const clonesDespues = crearClones();
        clonesAntes.reverse().forEach((clon) => pista.insertBefore(clon, pista.firstChild));
        clonesDespues.forEach((clon) => pista.appendChild(clon));

        const todosLosSlides = Array.from(pista.querySelectorAll(".carrusel-slide"));
        domIndex = total;

        // Genera la tira de miniaturas con las 7 fotografías
        let thumbs = [];
        if (miniaturasContenedor) {
            slidesOriginales.forEach((slide, i) => {
                const img = slide.querySelector("img");
                const thumb = document.createElement("button");
                thumb.type = "button";
                thumb.className = "carrusel-thumb" + (i === 0 ? " activo" : "");
                thumb.setAttribute("aria-pressed", i === 0 ? "true" : "false");
                thumb.setAttribute("aria-label", `Ver fotografía ${i + 1}: ${img?.alt || ""}`);
                const thumbImg = document.createElement("img");
                thumbImg.src = img?.getAttribute("src") || "";
                thumbImg.alt = "";
                thumb.appendChild(thumbImg);
                thumb.addEventListener("click", () => {
                    normalizarSiEsClon();
                    irADomIndex(total + i);
                });
                miniaturasContenedor.appendChild(thumb);
            });
            thumbs = Array.from(miniaturasContenedor.querySelectorAll(".carrusel-thumb"));
        }

        function obtenerMetaSlide(slide) {
            const img = slide.querySelector("img");
            const badge = slide.querySelector(".carrusel-caption-meta span");
            const desc = slide.querySelector(".carrusel-caption-meta p");
            return {
                src: img?.src || "",
                alt: img?.alt || "",
                etiqueta: badge?.textContent || "",
                etiquetaClase: badge?.className || "etiqueta-terracota",
                descripcion: desc?.textContent || img?.alt || ""
            };
        }

        function actualizarSpotlightInfo() {
            const meta = obtenerMetaSlide(slidesOriginales[indiceReal]);
            if (spotlightEtiqueta) {
                spotlightEtiqueta.textContent = meta.etiqueta;
                spotlightEtiqueta.className = meta.etiquetaClase;
            }
            if (spotlightDesc) {
                spotlightDesc.textContent = meta.descripcion;
            }
            if (contadorCarrusel) {
                const actual = String(indiceReal + 1).padStart(2, "0");
                const tot = String(total).padStart(2, "0");
                contadorCarrusel.textContent = `${actual} / ${tot}`;
            }
            thumbs.forEach((thumb, idx) => {
                const esActivo = idx === indiceReal;
                thumb.classList.toggle("activo", esActivo);
                thumb.setAttribute("aria-pressed", esActivo ? "true" : "false");
            });
        }

        function calcularTranslatePara(idx) {
            const slide = todosLosSlides[idx];
            if (!slide) return 0;
            const centroVentana = ventanaCarrusel.clientWidth / 2;
            const centroSlide = slide.offsetLeft + slide.offsetWidth / 2;
            return centroSlide - centroVentana;
        }

        function aplicarPosicion(idx, animar) {
            if (!animar) {
                pista.classList.add("sin-transicion");
            } else {
                pista.classList.remove("sin-transicion");
            }
            translateActual = calcularTranslatePara(idx);
            pista.style.transform = `translate3d(${-translateActual}px, 0, 0)`;
            todosLosSlides.forEach((s, i) => {
                s.classList.toggle("centro", i === idx);
            });
            if (!animar) {
                void pista.offsetWidth;
                pista.classList.remove("sin-transicion");
            }
        }

        function reiniciarBarraProgreso(activo) {
            if (!barraProgreso) return;
            barraProgreso.classList.remove("animando");
            void barraProgreso.offsetWidth;
            if (activo) {
                barraProgreso.classList.add("animando");
            }
        }

        function detenerAutoplay() {
            clearTimeout(carruselTimer);
            carruselTimer = null;
            if (barraProgreso) {
                barraProgreso.classList.remove("animando");
            }
        }

        function programarAutoplay() {
            clearTimeout(carruselTimer);
            const modalAbierto = document.getElementById("lightboxModal")?.classList.contains("abierto");
            if (pausadoManual || pausadoHover || arrastrando || document.hidden || modalAbierto) {
                if (barraProgreso) {
                    barraProgreso.classList.remove("animando");
                }
                return;
            }
            reiniciarBarraProgreso(true);
            carruselTimer = setTimeout(() => {
                irADomIndex(domIndex + 1);
            }, AUTOPLAY_MS);
        }

        pausarCarrusel = detenerAutoplay;
        reanudarCarrusel = programarAutoplay;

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

        function normalizarSiEsClon() {
            if (domIndex < total) {
                domIndex = domIndex + total;
                aplicarPosicion(domIndex, false);
            } else if (domIndex >= total * 2) {
                domIndex = domIndex - total;
                aplicarPosicion(domIndex, false);
            }
        }

        function irADomIndex(nuevoDomIndex) {
            const delta = nuevoDomIndex - domIndex;
            if (nuevoDomIndex < 1 || nuevoDomIndex > total * 3 - 2) {
                normalizarSiEsClon();
                nuevoDomIndex = domIndex + delta;
            }
            domIndex = Math.max(0, Math.min(total * 3 - 1, nuevoDomIndex));
            indiceReal = ((domIndex % total) + total) % total;
            aplicarPosicion(domIndex, true);
            actualizarSpotlightInfo();
            programarAutoplay();
        }

        pista.addEventListener("transitionend", (e) => {
            if (e.target === pista && e.propertyName === "transform") {
                normalizarSiEsClon();
            }
        });

        // Clic en tarjeta: si es la central abre lightbox; si es lateral, desliza hacia el centro
        todosLosSlides.forEach((slide, idx) => {
            slide.addEventListener("click", () => {
                if (Date.now() < ignorarClickHasta) return;
                if (idx === domIndex) {
                    const meta = obtenerMetaSlide(slide);
                    abrirLightbox(meta.src, meta.alt, `${meta.etiqueta} — ${meta.descripcion}`);
                } else {
                    irADomIndex(idx);
                }
            });
        });

        if (btnCarruselZoom) {
            btnCarruselZoom.addEventListener("click", () => {
                const meta = obtenerMetaSlide(slidesOriginales[indiceReal]);
                abrirLightbox(meta.src, meta.alt, `${meta.etiqueta} — ${meta.descripcion}`);
            });
        }

        aplicarPosicion(domIndex, false);
        actualizarSpotlightInfo();
        actualizarBotonAuto();
        programarAutoplay();

        window.addEventListener("resize", () => aplicarPosicion(domIndex, false));
        window.addEventListener("load", () => aplicarPosicion(domIndex, false));

        if (btnPrev) {
            btnPrev.addEventListener("click", () => irADomIndex(domIndex - 1));
        }

        if (btnNext) {
            btnNext.addEventListener("click", () => irADomIndex(domIndex + 1));
        }

        if (btnCarruselAuto) {
            btnCarruselAuto.addEventListener("click", () => {
                pausadoManual = !pausadoManual;
                actualizarBotonAuto();
                if (pausadoManual) {
                    detenerAutoplay();
                } else {
                    programarAutoplay();
                }
            });
        }

        const seccionCarrusel = document.getElementById("galeria-fotografica");
        if (carruselContenedor) {
            carruselContenedor.addEventListener("mouseenter", () => {
                pausadoHover = true;
                detenerAutoplay();
            });
            carruselContenedor.addEventListener("mouseleave", () => {
                pausadoHover = false;
                programarAutoplay();
            });
        }

        const zonaTecladoCarrusel = seccionCarrusel || carruselContenedor;
        if (zonaTecladoCarrusel) {
            zonaTecladoCarrusel.addEventListener("keydown", (e) => {
                if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    irADomIndex(domIndex - 1);
                } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    irADomIndex(domIndex + 1);
                }
            });
        }

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                detenerAutoplay();
            } else {
                programarAutoplay();
            }
        });

        // Arrastre con mouse o deslizamiento táctil
        let startX = 0;
        let lastDx = 0;

        ventanaCarrusel.addEventListener("pointerdown", (e) => {
            if (e.button !== 0 && e.pointerType === "mouse") return;
            arrastrando = true;
            seMovioArrastre = false;
            lastDx = 0;
            startX = e.clientX;
            detenerAutoplay();
            pista.classList.add("sin-transicion");
            ventanaCarrusel.classList.add("arrastrando");
        });

        window.addEventListener("pointermove", (e) => {
            if (!arrastrando) return;
            const dx = e.clientX - startX;
            lastDx = dx;
            if (Math.abs(dx) > 6) {
                seMovioArrastre = true;
            }
            if (seMovioArrastre) {
                pista.style.transform = `translate3d(${-(translateActual - dx)}px, 0, 0)`;
            }
        });

        const finalizarArrastre = () => {
            if (!arrastrando) return;
            arrastrando = false;
            ventanaCarrusel.classList.remove("arrastrando");
            pista.classList.remove("sin-transicion");

            if (seMovioArrastre) {
                ignorarClickHasta = Date.now() + 140;
                if (Math.abs(lastDx) > 48) {
                    irADomIndex(lastDx < 0 ? domIndex + 1 : domIndex - 1);
                } else {
                    aplicarPosicion(domIndex, true);
                    programarAutoplay();
                }
            } else {
                programarAutoplay();
            }
        };

        window.addEventListener("pointerup", finalizarArrastre);
        window.addEventListener("pointercancel", finalizarArrastre);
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
            const medidas = (tarjeta.querySelector(".medidas")?.textContent || "").toLowerCase();
            const categoriaAttr = (tarjeta.dataset.categoria || "").toLowerCase();
            const categorias = categoriaAttr.split(",").map((c) => c.trim()).filter(Boolean);

            const coincideTexto = !texto || titulo.includes(texto) || desc.includes(texto) || medidas.includes(texto) || categoriaAttr.includes(texto);
            const coincideCategoria = categoriaActiva === "todas" || categorias.includes(categoriaActiva.toLowerCase());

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
        pausarCarrusel();
    }

    function cerrarLightbox() {
        if (!lightbox || !lightbox.classList.contains("abierto")) return;
        lightbox.classList.remove("abierto");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        reanudarCarrusel();
    }

    document.querySelectorAll(".btn-zoom").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const tarjeta = btn.closest(".product");
            if (tarjeta) {
                const img = tarjeta.querySelector("img");
                const titulo = tarjeta.querySelector("h3")?.textContent || "";
                const desc = tarjeta.querySelector(".desc")?.textContent || "";
                if (img) {
                    abrirLightbox(img.src, img.alt, `${titulo} — ${desc}`);
                }
                return;
            }
            const portada = btn.closest(".portada-card");
            if (portada) {
                const img = portada.querySelector("img");
                const titulo = portada.querySelector(".portada-caption strong")?.textContent || "";
                const desc = portada.querySelector(".portada-caption span")?.textContent || "";
                if (img) {
                    abrirLightbox(img.src, img.alt, `${titulo} — ${desc}`);
                }
            }
        });
    });

    document.querySelectorAll(".portada-img-wrap").forEach((wrap) => {
        wrap.addEventListener("click", () => {
            const portada = wrap.closest(".portada-card");
            const img = wrap.querySelector("img");
            const titulo = portada?.querySelector(".portada-caption strong")?.textContent || "";
            const desc = portada?.querySelector(".portada-caption span")?.textContent || "";
            if (img) {
                abrirLightbox(img.src, img.alt, `${titulo} — ${desc}`);
            }
        });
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
    const TELEFONO_WHATSAPP = "573144002466";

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
        let tienePorConsultar = false;

        carrito.forEach((item, index) => {
            if (item.precio > 0) {
                sumaTotal += item.precio * item.cantidad;
            } else {
                tienePorConsultar = true;
            }
            const precioUnitTexto = item.precio > 0
                ? `${formatearPesos(item.precio)} c/u`
                : "Precio por consultar";
            html += `
                <div class="item-carrito">
                    <img class="item-thumb" src="${item.imagen}" alt="${item.nombre}">
                    <div class="item-detalle">
                        <strong>${item.nombre}</strong>
                        <p class="item-precio-unit">${precioUnitTexto}</p>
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
        if (tienePorConsultar && sumaTotal > 0) {
            totalCarrito.textContent = `${formatearPesos(sumaTotal)} (+ por consultar)`;
        } else if (tienePorConsultar) {
            totalCarrito.textContent = "Por consultar";
        } else {
            totalCarrito.textContent = formatearPesos(sumaTotal);
        }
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
            const precio = parseInt(tarjeta.dataset.precio, 10) || 0;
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
        let tienePorConsultar = false;

        carrito.forEach((item) => {
            if (item.precio > 0) {
                const sub = item.precio * item.cantidad;
                total += sub;
                mensaje += `• ${item.cantidad}x ${item.nombre} (${formatearPesos(sub)})\n`;
            } else {
                tienePorConsultar = true;
                mensaje += `• ${item.cantidad}x ${item.nombre} (Precio por consultar)\n`;
            }
        });

        const totalTexto = tienePorConsultar && total > 0
            ? `${formatearPesos(total)} (+ piezas por consultar)`
            : tienePorConsultar
                ? "Por consultar"
                : formatearPesos(total);

        mensaje += `\n*Total estimado:* ${totalTexto}\n`;
        mensaje += `*Nombre:* ${cliente}\n`;
        mensaje += `*Ciudad:* ${ciudad}`;

        const urlWhatsapp = `https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
        window.open(urlWhatsapp, "_blank");
    });
});
