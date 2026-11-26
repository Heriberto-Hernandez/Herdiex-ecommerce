# E-Commerce de Ropa (Entorno Local)

Aplicación web de comercio electrónico enfocada en la compra de prendas de vestir, con selección de atributos como color, lista de deseos, carrito de compras, checkout simulado, envío de correo de confirmación y verificación de inicio de sesión mediante código OTP.

> **Estado del Proyecto:** Actualmente operativo en **entorno local** (sin despliegue en línea aún) y con **pasarela de pago simulada**.

---

## Funcionalidades Implementadas

* **Autenticación con Código OTP:** Flujo de inicio de sesión que envía un código de verificación de un solo uso (OTP) para validar el acceso.
* **Catálogo y Selección por Atributos:** Exploración de prendas con opción de elegir variantes como color antes de agregarlas.
* **Lista de Deseos (Wishlist):** Guardado de prendas de interés para consultarlas o moverlas al carrito posteriormente.
* **Carrito de Compras:** Gestión de productos seleccionados, cantidades y actualización del resumen de compra.
* **Checkout Simulado y Notificación por Correo:** Flujo de pago simulado para pruebas y envío de correo electrónico de confirmación al completar el pedido.

---

## Alcance y Notas Técnicas

* **Ejecución Local:** El proyecto corre de manera local en el equipo de desarrollo, por lo que requiere configurar el entorno local, la base de datos y las credenciales del servicio de correo para probar el envío de OTP y confirmaciones.
* **Pagos en Modo Simulación:** El apartado de cobro simula el procesamiento de la compra sin cargos reales ni integración con pasarela productiva.

---

## Cómo Ejecutar en Local

1. **Clonar el repositorio:**   ```bash
