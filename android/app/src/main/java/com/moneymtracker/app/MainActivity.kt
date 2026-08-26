package com.moneymtracker.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.moneymtracker.app.presentation.navigation.Screen
import com.moneymtracker.app.presentation.navigation.bottomNavItems
import com.moneymtracker.app.presentation.auth.AuthScreen
import com.moneymtracker.app.presentation.home.HomeScreen
import com.moneymtracker.app.presentation.transactions.TransactionsScreen
import com.moneymtracker.app.presentation.accounts.AccountsScreen
import com.moneymtracker.app.presentation.categories.CategoriesScreen
import com.moneymtracker.app.presentation.budgets.BudgetsScreen
import com.moneymtracker.app.presentation.goals.GoalsScreen
import com.moneymtracker.app.presentation.bills.BillsScreen
import com.moneymtracker.app.presentation.recurring.RecurringScreen
import com.moneymtracker.app.presentation.ai.AiAssistantScreen
import com.moneymtracker.app.presentation.settings.SettingsScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MaterialTheme {
                MoneyTrackerNavHost()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MoneyTrackerNavHost() {
    val navController = rememberNavController()
    val authViewModel: com.moneymtracker.app.presentation.auth.AuthViewModel = viewModel()
    val authState by authViewModel.state.collectAsState()

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val showBottomBar = currentRoute in bottomNavItems.map { it.route }

    Scaffold(
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    bottomNavItems.forEach { screen ->
                        NavigationBarItem(
                            icon = { Icon(screen.icon, contentDescription = screen.title) },
                            label = { Text(screen.title) },
                            selected = currentRoute == screen.route,
                            onClick = {
                                if (currentRoute != screen.route) {
                                    navController.navigate(screen.route) {
                                        popUpTo(Screen.Home.route) { saveState = true }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                }
                            }
                        )
                    }
                }
            }
        }
    ) { paddingValues ->
        NavHost(
            navController = navController,
            startDestination = if (authState.isAuthenticated) Screen.Home.route else Screen.Login.route,
            modifier = Modifier.padding(paddingValues)
        ) {
            composable(Screen.Login.route) {
                AuthScreen(
                    isLogin = true,
                    onAuthSuccess = { navController.navigate(Screen.Home.route) { popUpTo(Screen.Login.route) { inclusive = true } } },
                    onNavigateToSignup = { navController.navigate(Screen.Signup.route) }
                )
            }
            composable(Screen.Signup.route) {
                AuthScreen(
                    isLogin = false,
                    onAuthSuccess = { navController.navigate(Screen.Home.route) { popUpTo(Screen.Login.route) { inclusive = true } } },
                    onNavigateToSignup = {}
                )
            }
            composable(Screen.Home.route) {
                HomeScreen(onNavigate = { navController.navigate(it) })
            }
            composable(Screen.Transactions.route) {
                TransactionsScreen()
            }
            composable(Screen.Accounts.route) {
                AccountsScreen()
            }
            composable(Screen.Categories.route) {
                CategoriesScreen()
            }
            composable(Screen.Budgets.route) {
                BudgetsScreen()
            }
            composable(Screen.Goals.route) {
                GoalsScreen()
            }
            composable(Screen.Bills.route) {
                BillsScreen()
            }
            composable(Screen.Recurring.route) {
                RecurringScreen()
            }
            composable(Screen.AiAssistant.route) {
                AiAssistantScreen()
            }
            composable(Screen.Settings.route) {
                SettingsScreen(onSignOut = {
                    authViewModel.signOut {
                        navController.navigate(Screen.Login.route) { popUpTo(0) { inclusive = true } }
                    }
                })
            }
        }
    }
}
