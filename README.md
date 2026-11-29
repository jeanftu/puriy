# Puriy · demo

Demo de Puriy, una plataforma para agencias de turismo escolar: inscripción y documentos en línea, cuotas con cobranza y conciliación, y una tarjeta QR por alumno que avisa a su familia en cada punto de control. Es un proyecto académico del curso de Administración Estratégica (FII, UNMSM).

- `index.html`: la portada, con accesos a cada vista y una guía de prueba.
- `app/`: el MVP completo. Vistas de agencia (resumen, viajes, pasajeros, documentos, finanzas, operación, evaluación, tarjetas QR), apoderado, estudiante, coordinador y presentación. Todo se sincroniza en tiempo real con Firebase Realtime Database (`/puriy/v2`). Sin conexión o sin permisos, funciona en modo local (este navegador). `?local=1` fuerza el modo local.
- `demo/`: redirige a `app/` conservando el `#`, para que las tarjetas QR ya impresas (`demo/#scan-<alumno>`) sigan funcionando.
- `v1/`: la primera demo, solo con escaneos QR.
- `prototipo/`: la vista estática de la app del padre.
- `database.rules.json`: las reglas de la base de datos. Hay que publicarlas en la consola de Firebase para que `app/` pueda escribir.

Todos los nombres, viajes y cifras son ficticios.
