package com.moneymtracker.app.presentation.home

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.moneymtracker.app.data.local.AppDatabase
import com.moneymtracker.app.data.local.CachedTransaction
import com.moneymtracker.app.data.remote.SupabaseRepository
import com.moneymtracker.app.domain.model.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class HomeState(
    val isLoading: Boolean = true,
    val accounts: List<Account> = emptyList(),
    val transactions: List<Transaction> = emptyList(),
    val budgets: List<Budget> = emptyList(),
    val goals: List<Goal> = emptyList(),
    val insights: List<AiInsight> = emptyList(),
    val totalBalance: Double = 0.0,
    val monthIncome: Double = 0.0,
    val monthExpense: Double = 0.0
)

class HomeViewModel(application: Application) : AndroidViewModel(application) {
    private val repo = SupabaseRepository()
    private val db = AppDatabase.getInstance(application)
    private val _state = MutableStateFlow(HomeState())
    val state = _state.asStateFlow()

    init { loadData() }

    fun loadData() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            try {
                val now = java.time.LocalDate.now()
                val startOfMonth = now.withDayOfMonth(1).toString()

                val accounts = repo.getAccounts()
                val transactions = repo.getTransactions()
                val budgets = repo.getBudgets()
                val goals = repo.getGoals()
                val insights = repo.getInsights()

                val monthTx = transactions.filter { it.transaction_date >= startOfMonth }
                val totalBalance = accounts.sumOf { it.balance }
                val monthIncome = monthTx.filter { it.type == "income" }.sumOf { it.amount }
                val monthExpense = monthTx.filter { it.type == "expense" }.sumOf { it.amount }

                // Cache transactions for offline use
                db.transactionDao().deleteAll()
                db.transactionDao().insertAll(transactions.map {
                    CachedTransaction(it.id, it.user_id, it.account_id, it.category_id, it.type, it.amount,
                        it.description, it.transaction_date, it.created_at, it.categories?.name, it.accounts?.name)
                })

                _state.value = _state.value.copy(
                    isLoading = false, accounts = accounts, transactions = monthTx,
                    budgets = budgets, goals = goals, insights = insights,
                    totalBalance = totalBalance, monthIncome = monthIncome, monthExpense = monthExpense
                )
            } catch (e: Exception) {
                // Fallback to cache
                val cached = db.transactionDao().getAll()
                _state.value = _state.value.copy(
                    isLoading = false,
                    transactions = cached.map {
                        Transaction(id = it.id, user_id = it.user_id, account_id = it.account_id,
                            category_id = it.category_id, type = it.type, amount = it.amount,
                            description = it.description, transaction_date = it.transaction_date)
                    }
                )
            }
        }
    }
}
