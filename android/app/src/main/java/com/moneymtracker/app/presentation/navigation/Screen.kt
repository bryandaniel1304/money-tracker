package com.moneymtracker.app.presentation.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.ui.graphics.vector.ImageVector

sealed class Screen(val route: String, val title: String, val icon: ImageVector) {
    object Home : Screen("home", "Beranda", Icons.Default.Home)
    object Transactions : Screen("transactions", "Transaksi", Icons.Default.SwapHoriz)
    object Accounts : Screen("accounts", "Akun", Icons.Default.AccountBalance)
    object Categories : Screen("categories", "Kategori", Icons.Default.Category)
    object Budgets : Screen("budgets", "Anggaran", Icons.Default.PieChart)
    object Goals : Screen("goals", "Target", Icons.Default.Flag)
    object Bills : Screen("bills", "Tagihan", Icons.Default.Receipt)
    object Recurring : Screen("recurring", "Berulang", Icons.Default.Repeat)
    object AiAssistant : Screen("ai_assistant", "AI Asisten", Icons.Default.Bot)
    object Settings : Screen("settings", "Pengaturan", Icons.Default.Settings)
    object Login : Screen("login", "Login", Icons.Default.Login)
    object Signup : Screen("signup", "Signup", Icons.Default.PersonAdd)
}

val bottomNavItems = listOf(Screen.Home, Screen.Transactions, Screen.Budgets, Screen.AiAssistant, Screen.Settings)
