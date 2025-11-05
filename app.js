// Ejecutamos todo cuando el DOM esté cargado
document.addEventListener('DOMContentLoaded', () => {

    // --- Constantes y Referencias DOM ---
    const ipInput = document.getElementById('ip-input');
    const lookupButton = document.getElementById('lookup-button');
    const trackMeButton = document.getElementById('track-me-button');
    const ipDetailsDiv = document.getElementById('ip-details');
    const geolocationDetailsDiv = document.getElementById('geolocation-details');
    const historyListDiv = document.getElementById('history-list');
    const messageBox = document.getElementById('message-box');
    const loadingSpinner = document.getElementById('loading-spinner');
    const historyCountSpan = document.getElementById('history-count');
    
    // Simulación de un usuario que ha iniciado sesión
    const SIMULATED_USER_ID = 1; 

    // --- Simulación de API de Redes (Mocks) ---
    // (Estas funciones simulan la obtención de datos. En una app real, llamarían a una API externa)
    
    const getPublicIP = () => {
         return new Promise(resolve => {
            setTimeout(() => {
                // IP de ejemplo de Bolivia (La Paz)
                resolve("181.115.112.113"); 
            }, 300);
        });
    };

    const mockLookupIP = (ip) => {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
                     reject(new Error("Formato de IP inválido."));
                     return;
                }
                const data = { ip, isp: "ISP Desconocido", city: "Ciudad Desconocida", country: "País Desconocido", latitude: 0, longitude: 0, timezone: "UTC", organization: "N/A", region: "N/A", zipCode: "N/A", reverseDNS: "N/A", isMobile: false, securityThreat: "Desconocido", networkType: "N/A" };

                if (ip === "8.8.8.8") {
                    Object.assign(data, { isp: "Google LLC", city: "Mountain View", country: "Estados Unidos", latitude: 37.405, longitude: -122.078, networkType: "DNS Público", organization: "Alphabet Inc.", region: "California", zipCode: "94043", reverseDNS: "dns.google", isMobile: false, securityThreat: "Inofensivo", timezone: "America/Los_Angeles" });
                } else if (ip.startsWith("192.168.") || ip.startsWith("10.")) {
                    Object.assign(data, { isp: "Red Privada (LAN)", city: "Local Host", country: "N/A", latitude: null, longitude: null, networkType: "Red Local (RFC 1918)", organization: "LAN Doméstica", region: "Local", zipCode: "00000", reverseDNS: "gateway.local", isMobile: false, securityThreat: "N/A", timezone: "N/A" });
                } else if (ip === "181.115.112.113") {
                     Object.assign(data, { isp: "Empresa Nacional de Telecomunicaciones S.A.", city: "La Paz", country: "Bolivia", latitude: -16.500, longitude: -68.150, networkType: "ISP (ENTEL)", organization: "ENTEL S.A. - Bolivia", region: "Departamento de La Paz", zipCode: "0101", reverseDNS: "host-113.entel.bo", isMobile: true, securityThreat: "Bajo", timezone: "America/La_Paz" });
                } else {
                    Object.assign(data, { isp: "ISP Aleatorio", city: "Ciudad Aleatoria", country: "País Aleatorio", latitude: (Math.random()*180-90).toFixed(4), longitude: (Math.random()*360-180).toFixed(4), networkType: "Desconocida", organization: "Red Genérica Global", region: "Región X", zipCode: "99999", reverseDNS: "host.random-isp.net", isMobile: Math.random() > 0.5, securityThreat: (Math.random() < 0.1) ? "Alto" : (Math.random() < 0.3) ? "Medio" : "Bajo" });
                }
                resolve(data);
            }, 800);
        });
    };

    // --- Lógica de Base de Datos (via API/Fetch) ---
    
    /**
     * Guarda un resultado en la base de datos MySQL (via API)
     */
    const saveLookup = async (data) => {
        try {
            // Añadimos el ID del usuario simulado a los datos
            const dataToSave = { ...data, userId: SIMULATED_USER_ID };
            
            const response = await fetch('api.php?action=save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSave)
            });
            
            if (!response.ok) {
                throw new Error('Error en la respuesta del servidor al guardar.');
            }
            
            const result = await response.json();
            if (result.status !== 'success') {
                throw new Error(result.message || 'Error al guardar en la BD.');
            }
            // Después de guardar, actualizamos el historial
            await fetchHistory(); 
            
        } catch (error) {
            console.error("Error al guardar historial:", error);
            showMessage("No se pudo guardar el historial en MySQL.", true);
        }
    };

    /**
     * Obtiene el historial desde la base de datos MySQL (via API)
     */
    const fetchHistory = async () => {
        try {
            const response = await fetch(`api.php?action=get_history&userId=${SIMULATED_USER_ID}`);
            if (!response.ok) {
                throw new Error('Error al cargar el historial.');
            }
            const history = await response.json();
            renderHistory(history);
        } catch (error) {
            console.error("Error al cargar historial:", error);
            historyListDiv.innerHTML = `<p class="text-red-500 text-sm">Error al cargar historial de MySQL.</p>`;
        }
    };

    // --- Funciones de Renderizado (UI) ---
    
    const getSecurityColor = (threat) => {
        if (threat === "Alto") return 'bg-red-500';
        if (threat === "Medio") return 'bg-orange-400';
        if (threat === "Bajo" || threat === "Inofensivo") return 'bg-green-500';
        return 'bg-gray-400';
    };

    const renderDetails = (data) => {
        const securityClass = getSecurityColor(data.securityThreat);
        ipDetailsDiv.innerHTML = `
            <div class="space-y-6">
                <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-2 border-b border-gray-200">
                    <p class="text-4xl font-extrabold emi-blue mb-2 sm:mb-0">${data.ip}</p>
                    <span class="px-3 py-1 text-sm font-bold text-white rounded-full shadow ${securityClass}">
                        Amenaza: ${data.securityThreat}
                    </span>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="p-4 border-l-4 border-emi-yellow bg-gray-50 rounded-lg">
                        <h3 class="font-semibold text-gray-500 text-sm uppercase">Organización / ISP</h3>
                        <p class="text-lg text-gray-900 font-bold">${data.organization || data.isp}</p>
                    </div>
                    <div class="p-4 border-l-4 border-emi-yellow bg-gray-50 rounded-lg">
                        <h3 class="font-semibold text-gray-500 text-sm uppercase">Ubicación Geográfica</h3>
                        <p class="text-lg text-gray-900">${data.city}, ${data.region} (${data.zipCode}), ${data.country}</p>
                    </div>
                </div>
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
                    <div class="p-3 bg-emi-blue-light rounded-lg">
                        <h3 class="font-semibold text-gray-600 text-xs uppercase">Lat/Lon (Aprox.)</h3>
                        <p class="text-sm text-gray-800 font-mono">${data.latitude || 'N/A'} / ${data.longitude || 'N/A'}</p>
                    </div>
                    <div class="p-3 bg-emi-blue-light rounded-lg">
                        <h3 class="font-semibold text-gray-600 text-xs uppercase">Zona Horaria</h3>
                        <p class="text-sm text-gray-800">${data.timezone || 'N/A'}</p>
                    </div>
                    <div class="p-3 bg-emi-blue-light rounded-lg">
                        <h3 class="font-semibold text-gray-600 text-xs uppercase">Reverse DNS (PTR)</h3>
                        <p class="text-sm text-gray-800 font-mono truncate">${data.reverseDNS || 'N/A'}</p>
                    </div>
                    <div class="p-3 bg-emi-blue-light rounded-lg">
                        <h3 class="font-semibold text-gray-600 text-xs uppercase">Conexión</h3>
                        <p class="text-sm text-gray-800">${data.isMobile ? 'Móvil (3G/4G/5G)' : 'Fija (Cable/Fibra)'}</p>
                    </div>
                </div>
                <div class="p-4 bg-emi-yellow rounded-lg text-black">
                    <h3 class="font-bold text-sm uppercase mb-1">Clasificación de Red (RFC/Función)</h3>
                    <p class="text-base">${data.networkType || 'General'}</p>
                </div>
            </div>
        `;
    };
    
    const renderGeolocation = (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        geolocationDetailsDiv.innerHTML = `
            <div class="space-y-4">
                <p class="text-3xl font-extrabold emi-blue">Posición Adquirida</p>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="p-4 bg-gray-50 rounded-lg">
                        <h3 class="font-semibold text-gray-500 text-sm uppercase">Latitud</h3>
                        <p class="text-lg text-gray-900 font-mono">${latitude.toFixed(6)}</p>
                    </div>
                    <div class="p-4 bg-gray-50 rounded-lg">
                        <h3 class="font-semibold text-gray-500 text-sm uppercase">Longitud</h3>
                        <p class="text-lg text-gray-900 font-mono">${longitude.toFixed(6)}</p>
                    </div>
                     <div class="p-4 bg-emi-yellow rounded-lg">
                        <h3 class="font-semibold text-gray-700 text-sm uppercase">Precisión</h3>
                        <p class="text-lg text-black font-mono">~ ${accuracy.toFixed(0)} metros</p>
                    </div>
                </div>
                <p class="text-sm text-gray-600 italic">Esta es la ubicación física de tu dispositivo (obtenida por GPS/Wi-Fi), no la ubicación de tu IP.</p>
            </div>
        `;
    };
    
    const renderHistory = (history) => {
        historyCountSpan.textContent = `(${history.length})`;
        if (history.length === 0) {
            historyListDiv.innerHTML = '<p class="text-gray-500 text-sm italic">Sin registros en la base de datos.</p>';
            return;
        }
        historyListDiv.innerHTML = history.map(item => {
            const date = new Date(item.lookup_time).toLocaleTimeString('es-ES');
            const isMyIp = item.lookup_type === 'Mi IP';
            return `
                <div class="p-3 bg-gray-50 hover:bg-blue-100 rounded-lg border border-gray-100 cursor-pointer transition duration-200 history-item" data-ip="${item.ip}">
                    <div class="flex justify-between items-center">
                        <span class="font-mono text-gray-800 font-semibold">${item.ip}</span>
                        ${isMyIp ? '<span class="text-xs font-semibold px-2 py-0.5 bg-emi-yellow text-black rounded-full">Mi IP</span>' : ''}
                    </div>
                    <p class="text-sm text-gray-600 truncate mt-1">${item.organization || item.isp}</p>
                    <p class="text-xs text-gray-400 text-right">${date}</p>
                </div>
            `;
        }).join('');
        document.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                ipInput.value = item.getAttribute('data-ip');
                performLookup(ipInput.value);
            });
        });
    };

    // --- Lógica Principal de la Aplicación ---

    const showMessage = (text, isError = false) => {
        messageBox.textContent = text;
        messageBox.classList.remove('hidden', 'bg-red-100', 'text-red-800', 'bg-yellow-100', 'text-yellow-800');
        messageBox.classList.add(isError ? 'bg-red-100' : 'bg-yellow-100', isError ? 'text-red-800' : 'text-yellow-800');
        messageBox.classList.remove('hidden');
        setTimeout(() => messageBox.classList.add('hidden'), 5000);
    };

    const toggleLoading = (isLoading) => {
        lookupButton.disabled = isLoading;
        trackMeButton.disabled = isLoading;
        ipInput.disabled = isLoading;
        loadingSpinner.classList.toggle('hidden', !isLoading);
        if(isLoading) {
             ipDetailsDiv.innerHTML = '<p class="text-gray-500">Analizando...</p>';
             geolocationDetailsDiv.innerHTML = '<p class="text-gray-500">Esperando permiso...</p>';
        }
    };

    /**
     * Realiza la búsqueda de una IP específica.
     */
    const performLookup = async (ip, type = 'IP Manual') => {
        if (!ip) {
            showMessage("Por favor, introduce una dirección IP.", true);
            return;
        }
        toggleLoading(true);
        try {
            const data = await mockLookupIP(ip);
            renderDetails(data);
            
            // Guardar en la base de datos (con el tipo 'IP Manual' o 'Mi IP')
            await saveLookup({ ...data, type: type });
            
        } catch (error) {
            console.error("Error en lookup:", error);
            showMessage(error.message, true);
            ipDetailsDiv.innerHTML = `<p class="text-red-500">Error: ${error.message}</p>`;
        } finally {
            toggleLoading(false);
        }
    };

    /**
     * Obtiene la IP pública y la geolocalización del dispositivo.
     */
    const trackMyLocation = async () => {
        toggleLoading(true);
        
        // 1. Obtener Geolocalización (Precisa)
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    renderGeolocation(position);
                    showMessage("Ubicación del dispositivo obtenida con éxito.", false);
                },
                (error) => {
                    let msg = "No se pudo obtener la geolocalización. ";
                    if (error.code === 1) msg += "Permiso denegado.";
                    else msg += "Intente de nuevo.";
                    showMessage(msg, true);
                    geolocationDetailsDiv.innerHTML = `<p class="text-red-500">${msg}</p>`;
                }
            );
        } else {
             showMessage("Geolocalización no es soportada por este navegador.", true);
        }

        // 2. Obtener IP Pública (General) y guardarla
        try {
            const myPublicIp = await getPublicIP();
            ipInput.value = myPublicIp;
            
            // Llamamos a performLookup, pero le pasamos el tipo 'Mi IP'
            await performLookup(myPublicIp, 'Mi IP');
            
        } catch (error) {
            console.error("Error en trackMyLocation (IP):", error);
            showMessage("Error al obtener IP pública.", true);
        } finally {
            toggleLoading(false);
        }
    };

    // --- Event Listeners ---
    lookupButton.addEventListener('click', () => performLookup(ipInput.value.trim()));
    ipInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performLookup(ipInput.value.trim());
    });
    trackMeButton.addEventListener('click', trackMyLocation);
    
    // --- Carga Inicial ---
    fetchHistory(); // Cargar el historial al iniciar la app
});