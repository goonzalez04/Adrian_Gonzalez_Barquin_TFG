
    const mapa = L.map('mapa').setView([42.367778, -4.026667], 15);

    const COLORES = {
        // Cereales: amarillos y naranjas
        trigo: "#f2c12e",      // amarillo
        cebada: "#d98c3a",     // naranja
        avena: "#f5e6a8",      // beige claro
        // Leguminosas: verdes
        titarro: "#4caf50",    // verde claro
        lentejas: "#1b5e20",   // verde oscuro
        // Oleaginosas
        girasol: "#c62828",    // rojo granate
        // Barbecho
        barbecho: "#8d6e63"    // marrón
    };

    const leyenda = L.control({ position: "bottomright" });

    leyenda.onAdd = function(){
        const div = L.DomUtil.create("div", "leyenda");
        for (const [cultivo, color] of Object.entries(COLORES)) {
            div.innerHTML += `<span style="background: ${color}"></span>${cultivo}<br>`;
        }
        return div;
    };

    leyenda.addTo(mapa);
        


    const capaOSM = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    });
    capaOSM.addTo(mapa);

    const capaSatelite = L.tileLayer.wms('https://www.ign.es/wms-inspire/pnoa-ma', {
        layers: 'OI.OrthoimageCoverage',
        format: 'image/jpeg',
        version: '1.3.0',
        maxZoom: 20,
        attribution: 'PNOA © Instituto Geográfico Nacional'
        });

    const capaSigpac = L.tileLayer.wms('https://sigpac-hubcloud.es/wms', {
        layers: 'recinto',
        format: 'image/png',
        transparent: true,
        version: '1.3.0',
        attribution: 'SIGPAC © FEGA'
    });
    capaSigpac.addTo(mapa);

    const controlCapas = L.control.layers(
        {"Mapa": capaOSM, "Satélite": capaSatelite},
        {"Recintos SIGPAC": capaSigpac},
    
    ).addTo(mapa);

    let capaRecintos;

    async function cargarRecintos() {
        const respuesta = await fetch("/recintos");
        const geojson = await respuesta.json();

        capaRecintos = L.geoJSON(geojson,{
            style: {color: "black", weight: 2, fillColor: "gray", fillOpacity: 0.5}
        });

        capaRecintos.addTo(mapa)
        controlCapas.addOverlay(capaRecintos, "Mis parcelas");
        mapa.fitBounds(capaRecintos.getBounds())
            
            
    }

cargarRecintos()    


    


        // Tabla de cultivos, al abrir la página
    async function cargarCultivos() {
        const respuesta = await fetch("/cultivos");
        const cultivos = await respuesta.json();

        const cuerpo = document.querySelector("#tabla-cultivos tbody");
        for (const c of cultivos) {
            const fila = document.createElement("tr");
            fila.innerHTML = `<td>${c.nombre}</td><td>${c.dosis_kg_ha}</td><td>${c.stock_semilla_kg}</td>`;
            cuerpo.appendChild(fila);
        }
    }

    // Funcion para quitar todos los botones activos cuando se reinicie la apliacion.
    function quitarBotonesActivos() {
        document.getElementById("boton-2024").classList.remove("activo");
        document.getElementById("boton-2025").classList.remove("activo");
        document.getElementById("boton-2026").classList.remove("activo");
        document.getElementById("boton-plan").classList.remove("activo");
    }

    // Tarjetas del panel: número de recintos y superficie total
    async function cargarResumen() {
        const respuesta = await fetch("/parcelas");
        const parcelas = await respuesta.json();

        let total = 0;
        for (const p of parcelas) {
            total += p.superficie_ha;
        }

        document.getElementById("num-recintos").textContent = parcelas.length;
        document.getElementById("num-hectareas").textContent =
            total.toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " ha";
    }

    // Pausa de "ms" milisegundos dentro de una función async
    function esperar(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Al pulsar el botón: lanza el cálculo y pregunta cada 3 s hasta que termina
    async function optimizar() {
        const boton = document.getElementById("boton-optimizar");
        const estado = document.getElementById("estado");
        const resultado = document.getElementById("resultado");

        boton.disabled = true;
        resultado.hidden = true;
        estado.textContent = "Calculando… puede tardar un par de minutos";

            
        const riesgo = 1 - document.getElementById("riesgo").value;
        const respuesta = await fetch("/optimizar?riesgo=" + riesgo, { method: "POST" });
        const id = (await respuesta.json()).id;

        let trabajo = { estado: "calculando" };
        while (trabajo.estado === "calculando") {
            await esperar(3000);
            trabajo = await (await fetch("/optimizar/" + id)).json();
        }

        if (trabajo.estado === "error") {
            estado.textContent = "Error: " + trabajo.detalle;
        } else {
            estado.textContent = "";
            mostrarResultado(trabajo);
        }
        boton.disabled = false;
    }

    // Pinta el margen, las hectáreas por cultivo y el plan de cada parcela
    function mostrarResultado(trabajo) {
        document.getElementById("margen").textContent = trabajo.margen_esperado;
        document.getElementById("violaciones").textContent = trabajo.violaciones;

        const cuerpoHa = document.querySelector("#tabla-hectareas tbody");
        cuerpoHa.innerHTML = "";
        for (const [cultivo, ha] of Object.entries(trabajo.hectareas)) {
            const fila = document.createElement("tr");
            fila.innerHTML = `<td>${cultivo}</td><td>${ha}</td>`;
            cuerpoHa.appendChild(fila);
        }

        const cuerpoPlan = document.querySelector("#tabla-plan tbody");
        cuerpoPlan.innerHTML = "";
        for (const p of trabajo.plan) {
            const fila = document.createElement("tr");
            fila.innerHTML = `<td>${p.id}</td><td>${p.superficie_ha}</td>` +
                             `<td>${p.cultivos[0]}</td><td>${p.cultivos[1]}</td><td>${p.cultivos[2]}</td>`;
            cuerpoPlan.appendChild(fila);
        }


        planPorId = {}
        for (const p of trabajo.plan){
            planPorId[p.id] = p
        }

        capaRecintos.eachLayer(capa => {
            const id = capa.feature.properties.id;
            const p = planPorId[id];

            capa.setStyle({ fillColor: COLORES[p.cultivos[0]], fillOpacity: 0.7 });
                
        });

        document.getElementById("resultado").hidden = false;
        document.getElementById("boton-plan").hidden = false;
    }


    async function mostrarAnio(indice){

        quitarBotonesActivos();

        document.getElementById("boton-" + (2024 + indice)).classList.add("activo");
        
        const respuesta = await fetch("/parcelas");
        const parcelas = await respuesta.json();
        const hectareas = {};
        let total = 0;

        for (const p of parcelas){
            const cultivo = p.historial[indice]
            if (hectareas[cultivo] === undefined){
                hectareas[cultivo] = 0;
            }
            hectareas[cultivo]+= p.superficie_ha;
            total+=p.superficie_ha
        }

        const contenedor = document.getElementById("barras");
        contenedor.innerHTML = "";
        for (const cultivo in hectareas) {
            const porcentaje = hectareas[cultivo] / total * 100;
            const ha = hectareas[cultivo].toLocaleString("es-ES", { maximumFractionDigits: 1 });
            contenedor.innerHTML += `
                <div class="fila-cultivo">
                    <span class="nombre-cultivo">${cultivo}</span>
                    <div class="barra" style="width: ${porcentaje}%; background: ${COLORES[cultivo]};"></div>
                    <span style="margin-left: auto; width: 96px; text-align: right;">${ha} ha</span>
                </div>`;
        }   
    }

      
    cargarResumen();
    mostrarAnio(2); 
    document.getElementById("boton-optimizar").addEventListener("click", optimizar);