<?php
// -----------------------------------------------------------------
// API DE BACK-END PARA EL RASTREADOR DE IP (MySQL)
// -----------------------------------------------------------------

// --- 1. CONFIGURACIÓN DE LA BASE DE DATOS ---
// ¡¡¡CAMBIA ESTOS VALORES POR LOS DE TU SERVIDOR MYSQL!!!
$db_host = 'localhost'; // o '127.0.0.1'
$db_user = 'root';      // tu usuario de MySQL
$db_pass = '031404';          // tu contraseña de MySQL
$db_name = 'RASTREADOR'; // el nombre de la BD que creaste

// --- 2. CONEXIÓN A MYSQL ---
// Usamos mysqli para la conexión
$conn = new mysqli($db_host, $db_user, $db_pass, $db_name);

// Verificar conexión
if ($conn->connect_error) {
    die(json_encode(['error' => 'Error de conexión a la base de datos: ' . $conn->connect_error]));
}
$conn->set_charset('utf8mb4');

// --- 3. MANEJO DE RUTAS (API) ---
// Establecer la cabecera de respuesta como JSON
header('Content-Type: application/json');

// Obtener la acción solicitada (ej: ?action=save)
$action = $_GET['action'] ?? null;

switch ($action) {
    case 'save':
        handleSave($conn);
        break;

    case 'get_history':
        handleGetHistory($conn);
        break;

    default:
        echo json_encode(['error' => 'Acción no válida']);
        break;
}

// Cerrar la conexión
$conn->close();

// --- 4. FUNCIONES DE LA API ---

/**
 * Maneja el guardado de un nuevo registro (Query INSERT)
 */
function handleSave($conn) {
    // Obtener los datos JSON enviados desde app.js
    $data = json_decode(file_get_contents('php://input'), true);

    if (empty($data)) {
        echo json_encode(['status' => 'error', 'message' => 'No se recibieron datos']);
        return;
    }
    
    // ---------------------------------
    // ESTE ES EL QUERY INSERT QUE PEDISTE
    // ---------------------------------
    $sql = "INSERT INTO ip_lookups 
                (user_id, ip, isp, organization, city, region, country, zip_code, 
                 latitude, longitude, timezone, reverse_dns, is_mobile, 
                 security_threat, network_type, lookup_type)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
    
    // Usamos sentencias preparadas para evitar Inyección SQL
    $stmt = $conn->prepare($sql);
    
    // 'bind_param' asigna las variables a los '?' en el orden correcto
    // s = string, i = integer, d = double (decimal)
    $stmt->bind_param(
        "issssssddsssisss",
        $data['userId'],
        $data['ip'],
        $data['isp'],
        $data['organization'],
        $data['city'],
        $data['region'],
        $data['country'],
        $data['zipCode'],
        $data['latitude'],
        $data['longitude'],
        $data['timezone'],
        $data['reverseDNS'],
        $data['isMobile'],
        $data['securityThreat'],
        $data['networkType'],
        $data['type']
    );

    // Ejecutar el query
    if ($stmt->execute()) {
        echo json_encode(['status' => 'success', 'id' => $conn->insert_id]);
    } else {
        echo json_encode(['status' => 'error', 'message' => $stmt->error]);
    }
    $stmt->close();
}


/**
 * Maneja la obtención del historial (Query SELECT)
 */
function handleGetHistory($conn) {
    // Obtenemos el ID del usuario desde el query string
    $userId = (int)($_GET['userId'] ?? 0);

    if ($userId === 0) {
        echo json_encode(['error' => 'ID de usuario no válido']);
        return;
    }
    
    // ---------------------------------
    // ESTE ES EL QUERY SELECT QUE PEDISTE
    // ---------------------------------
    $sql = "SELECT id, ip, isp, organization, lookup_type, lookup_time 
            FROM ip_lookups 
            WHERE user_id = ? 
            ORDER BY lookup_time DESC 
            LIMIT 20";
            
    // Preparamos y ejecutamos
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    
    // Obtenemos los resultados
    $result = $stmt->get_result();
    $history = [];
    while ($row = $result->fetch_assoc()) {
        $history[] = $row;
    }
    
    // Devolvemos el historial como JSON
    echo json_encode($history);
    
    $stmt->close();
}

?>