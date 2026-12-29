package pe.fpc.campanas.core.model

import kotlin.time.Instant

/** Rol del usuario. La app la usan promotores; coordinador y administrador también pueden ingresar. */
enum class UserRole {
    PROMOTER, COORDINATOR, ADMINISTRATOR;

    companion object
}

data class User(val id: String, val name: String, val email: String, val role: UserRole)

data class Workday(
    val id: String,
    val userId: String,
    val openedAt: Instant,
    val closedAt: Instant?,
) {
    val isOpen: Boolean get() = closedAt == null
}
