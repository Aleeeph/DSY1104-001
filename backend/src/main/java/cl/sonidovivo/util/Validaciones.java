package cl.sonidovivo.util;

import java.util.regex.Pattern;

/** Reglas de validación compartidas (equivalentes a utils/validators.js del frontend). */
public final class Validaciones {

    private static final Pattern TELEFONO = Pattern.compile("^(56)?9\\d{8}$");
    private static final Pattern OPERACION = Pattern.compile("^[A-Za-z0-9]{6,20}$");

    private Validaciones() {
    }

    /** Celular chileno: 9 dígitos que parten con 9, con o sin prefijo 56. */
    public static boolean telefonoValido(String telefono) {
        if (telefono == null) {
            return false;
        }
        return TELEFONO.matcher(telefono.replaceAll("[\\s+\\-()]", "")).matches();
    }

    /** Mínimo 8 caracteres, con al menos una letra y un número. */
    public static boolean passwordValida(String password) {
        if (password == null || password.length() < 8) {
            return false;
        }
        boolean letra = password.chars().anyMatch(Character::isLetter);
        boolean numero = password.chars().anyMatch(Character::isDigit);
        return letra && numero;
    }

    public static boolean operacionValida(String nroOperacion) {
        return nroOperacion != null && OPERACION.matcher(nroOperacion.trim()).matches();
    }

    public static boolean vacio(String texto) {
        return texto == null || texto.isBlank();
    }
}
