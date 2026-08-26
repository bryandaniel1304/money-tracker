package com.moneymtracker.app.presentation.budgets

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import com.moneymtracker.app.data.remote.SupabaseRepository
import com.moneymtracker.app.domain.model.*
import com.moneymtracker.app.presentation.components.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class BudgetsViewModel : ViewModel() {
    private val repo = SupabaseRepository()
    private val _budgets = MutableStateFlow<List<Budget>>(emptyList())
    val budgets = _budgets.asStateFlow()
    private val _transactions = MutableStateFlow<List<Transaction>>(emptyList())
    val transactions = _transactions.asStateFlow()
    private val _categories = MutableStateFlow<List<Category>>(emptyList())
    val categories = _categories.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            try {
                _budgets.value = repo.getBudgets()
                _transactions.value = repo.getTransactions()
                _categories.value = repo.getCategories()
            } catch (_: Exception) {}
        }
    }

    fun addBudget(budget: Budget) {
        viewModelScope.launch { repo.insertBudget(budget); load() }
    }

    fun deleteBudget(id: String) {
        viewModelScope.launch { repo.deleteBudget(id); load() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BudgetsScreen(viewModel: BudgetsViewModel = viewModel()) {
    val budgets by viewModel.budgets.collectAsState()
    val transactions by viewModel.transactions.collectAsState()
    val categories by viewModel.categories.collectAsState()
    var showDialog by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Anggaran", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            IconButton(onClick = { showDialog = true }) { Icon(Icons.Default.Add, "Tambah") }
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(budgets) { budget ->
                val spent = transactions.filter { it.type == "expense" && it.category_id == budget.category_id }.sumOf { it.amount }
                val progress = (spent / budget.amount).coerceIn(0.0, 1.0).toFloat()
                val pct = (progress * 100).toInt()

                Card {
                    Column(Modifier.padding(16.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(budget.categories?.name ?: "Total", fontWeight = FontWeight.Medium)
                            IconButton(onClick = { viewModel.deleteBudget(budget.id) }, modifier = Modifier.size(24.dp)) { Icon(Icons.Default.Delete, "Hapus", modifier = Modifier.size(16.dp)) }
                        }
                        Spacer(Modifier.height(8.dp))
                        ProgressIndicator(progress, Modifier.fillMaxWidth())
                        Spacer(Modifier.height(4.dp))
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("${formatCurrency(spent)}", style = MaterialTheme.typography.bodySmall)
                            Text("${formatCurrency(budget.amount)}", style = MaterialTheme.typography.bodySmall)
                        }
                        Text("${pct}% terpakai", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
            if (budgets.isEmpty()) { item { EmptyState("Belum ada anggaran") } }
        }
    }

    if (showDialog) {
        var amount by remember { mutableStateOf("") }
        var categoryId by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showDialog = false },
            title = { Text("Tambah Anggaran") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = amount, onValueChange = { amount = it }, label = { Text("Jumlah") }, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = { TextButton(onClick = { viewModel.addBudget(Budget(amount = amount.toDoubleOrNull() ?: 0.0, category_id = categoryId.ifEmpty { null })); showDialog = false }) { Text("Simpan") } },
            dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Batal") } }
        )
    }
}
