-- --------------------------------------------------------
-- Base de datos: `ip_tracker_db`
-- (Puedes cambiar este nombre)
-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `users`
-- Almacena los usuarios de la aplicación (para la relación)
--
CREATE TABLE `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Insertar un usuario de demostración
--
INSERT INTO `users` (`id`, `username`) VALUES (1, 'user_demo');

--
-- Estructura de tabla para la tabla `ip_lookups`
-- Almacena todos los resultados de las búsquedas
--
CREATE TABLE `ip_lookups` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `ip` varchar(45) NOT NULL,
  `isp` varchar(255) DEFAULT NULL,
  `organization` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `region` varchar(100) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `zip_code` varchar(20) DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `timezone` varchar(100) DEFAULT NULL,
  `reverse_dns` varchar(255) DEFAULT NULL,
  `is_mobile` tinyint(1) DEFAULT 0,
  `security_threat` varchar(50) DEFAULT NULL,
  `network_type` varchar(100) DEFAULT NULL,
  `lookup_type` varchar(50) DEFAULT 'IP Manual',
  `lookup_time` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `user_id_index` (`user_id`),
  KEY `ip_index` (`ip`),
  
  -- ---------------------------------
  -- Definición de la RELACIÓN
  -- ---------------------------------
  CONSTRAINT `fk_user_id` 
    FOREIGN KEY (`user_id`) 
    REFERENCES `users` (`id`) 
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;