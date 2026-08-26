package com.moneymtracker.app.presentation.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.moneymtracker.app.data.remote.SupabaseRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class AuthState(
    val isLoading: Boolean = false,
    val isAuthenticated: Boolean = false,
    val error: String? = null
)

class AuthViewModel : ViewModel() {
    private val repo = SupabaseRepository()
    private val _state = MutableStateFlow(AuthState())
    val state = _state.asStateFlow()

    init { checkAuth() }

    private fun checkAuth() {
        viewModelScope.launch {
            val userId = repo.getCurrentUserId()
            _state.value = _state.value.copy(isAuthenticated = userId != null)
        }
    }

    fun signIn(email: String, password: String, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true, error = null)
            try {
                repo.signIn(email, password)
                _state.value = _state.value.copy(isLoading = false, isAuthenticated = true)
                onSuccess()
            } catch (e: Exception) {
                _state.value = _state.value.copy(isLoading = false, error = e.message)
            }
        }
    }

    fun signUp(email: String, password: String, fullName: String, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true, error = null)
            try {
                repo.signUp(email, password, fullName)
                _state.value = _state.value.copy(isLoading = false, isAuthenticated = true)
                onSuccess()
            } catch (e: Exception) {
                _state.value = _state.value.copy(isLoading = false, error = e.message)
            }
        }
    }

    fun signOut(onDone: () -> Unit) {
        viewModelScope.launch {
            repo.signOut()
            _state.value = AuthState()
            onDone()
        }
    }
}
