CREATE TABLE `user` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `hasRedCard` tinyint(1) DEFAULT '0',
  `metroTrainingCompleted` tinyint(1) DEFAULT '0',
  `pauseStatus` tinyint(1) DEFAULT NULL,
  `lastInquiryDate` datetime DEFAULT NULL,
  `createdAt` datetime DEFAULT CURRENT_TIMESTAMP,
  `lastContactNote` longtext,
  `secondemail` varchar(255) DEFAULT NULL,
  `admin` tinyint(1) DEFAULT NULL,
  `firstname` varchar(255) NOT NULL,
  `lastname` varchar(255) NOT NULL,
  `phone_number` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `shift` (
  `id` int NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `late` tinyint(1) NOT NULL,
  `firstID` int DEFAULT NULL,
  `secondID` int DEFAULT NULL,
  `thirdID` int DEFAULT NULL,
  `einarbeitung` int DEFAULT NULL,
  `shiftcomment` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `date_late` (`date`,`late`),
  KEY `firstID` (`firstID`),
  KEY `secondID` (`secondID`),
  KEY `thirdID` (`thirdID`),
  CONSTRAINT `shift_ibfk_1` FOREIGN KEY (`firstID`) REFERENCES `user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `shift_ibfk_2` FOREIGN KEY (`secondID`) REFERENCES `user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `shift_ibfk_3` FOREIGN KEY (`thirdID`) REFERENCES `user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
