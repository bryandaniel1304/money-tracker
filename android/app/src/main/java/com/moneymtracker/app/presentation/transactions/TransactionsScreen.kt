package com.moneymtracker.app.presentation.transactions

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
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

data class TxState(
    val isLoading: Boolean = true,
    val transactions: List<Transaction> = emptyList(),
    val accounts: List<Account> = emptyList(),
    val categories: List<Category> = emptyList()
)

class TransactionsViewModel : ViewModel() {
    private val repo = SupabaseRepository()
    private val _state = MutableStateFlow(TxState())
    val state = _state.asStateFlow()

    init { loadData() }

    fun loadData() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            try {
                val tx = repo.getTransactions()
                val acc = repo.getAccounts()
                val cat = repo.getCategories()
                _state.value = _state.value.copy(isLoading = false, transactions = tx, accounts = acc, categories = cat)
            } catch (e: Exception) {
                _state.value = _state.value.copy(isLoading = false)
            }
        }
    }

    fun addTransaction(tx: Transaction) {
        viewModelScope.launch {
            repo.insertTransaction(tx)
            loadData()
        }
    }

    fun deleteTransaction(id: String) {
        viewModelScope.launch {
            repo.deleteTransaction(id)
            loadData()
        }
    }

    fun parseNaturalLanguage(text: String, onResult: (Transaction) -> Unit) {
        viewModelScope.launch {
            try {
                val result = repo.parseTransaction(text)
                // Parse result and create transaction
                val json = com.google.gson.JsonParser.parseString(result).asJsonObject
                val tx = Transaction(
                    amount = json.get("amount")?.asDouble ?: 0.0,
                    type = json.get("type")?.asString ?: "expense",
                    category_id = json.get("category_id")?.asString,
                    description = json.get("description")?.asString,
                    transaction_date = json.get("transaction_date")?.asString ?: java.time.LocalDate.now().toString()
                )
                onResult(tx)
            } catch (e: Exception) { }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TransactionsScreen(viewModel: TransactionsViewModel = viewModel()) {
    val state by viewModel.state.collectAsState()
    var showAddDialog by remember { mutableStateOf(false) }
    var quickAddText by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("Transaksi", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(16.dp))

        // Quick Add
        Card {
            Row(Modifier.padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.AutoAwesome, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(8.dp))
                OutlinedTextField(
                    value = quickAddText,
                    onValueChange = { quickAddText = it },
                    modifier = Modifier.weight(1f),
                    placeholder = { Text("beli kopi 25rb...") },
                    singleLine = true
                )
                IconButton(onClick = {
                    viewModel.parseNaturalLanguage(quickAddText) { tx ->
                        // Show form with parsed data
                        showAddDialog = true
                    }
                    quickAddText = ""
                }) { Icon(Icons.Default.Send, contentDescription = "Parse") }
            }
        }

        Spacer(Modifier.height(16.dp))

        if (state.isLoading) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(state.transactions) { tx ->
                    Card {
                        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                if (tx.type == "income") Icons.Default.ArrowUpward else Icons.Default.ArrowDownward,
                                contentDescription = null,
                                tint = if (tx.type == "income") Color(0xFF22C55E) else Color(0xFFEF4444),
                                modifier = Modifier.size(32.dp)
                            )
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text(tx.description ?: tx.categories?.name ?: "Transaksi", fontWeight = FontWeight.Medium)
                                Text("${tx.categories?.name ?: ""} · ${tx.transaction_date}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    "${if (tx.type == "income") "+" else "-"}${formatCurrency(tx.amount)}",
                                    color = if (tx.type == "income") Color(0xFF22C55E) else Color(0xFFEF4444),
                                    fontWeight = FontWeight.Medium
                                )
                                IconButton(onClick = { viewModel.deleteTransaction(tx.id) }, modifier = Modifier.size(24.dp)) {
                                    Icon(Icons.Default.Delete, contentDescription = "Hapus", modifier = Modifier.size(16.dp))
                                }
                            }
                        }
                    }
                }
                if (state.transactions.isEmpty()) {
                    item { EmptyState("Belum ada transaksi") }
                }
            }
        }
    }

    FloatingActionButton(onClick = { showAddDialog = true }, modifier = Modifier.padding(16.dp)) {
        Icon(Icons.Default.Add, contentDescription = "Tambah")
    }

    if (showAddDialog) {
        AddTransactionDialog(
            accounts = state.accounts,
            categories = state.categories,
            onDismiss = { showAddDialog = false },
            onSave = { tx -> viewModel.addTransaction(tx); showAddDialog = false }
        )
    }
}

@Composable
fun AddTransactionDialog(accounts: List<Account>, categories: List<Category>, onDismiss: () -> Unit, onSave: (Transaction) -> Unit) {
    var amount by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var type by remember { mutableStateOf("expense") }
    var accountId by remember { mutableStateOf(accounts.firstOrNull()?.id ?: "") }
    var categoryId by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Tambah Transaksi") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(selected = type == "expense", onClick = { type = "expense" }, label = { Text("Pengeluaran") })
                    FilterChip(selected = type == "income", onClick = { type = "income" }, label = { Text("Pemasukan") })
                }
                OutlinedTextField(value = amount, onValueChange = { amount = it }, label = { Text("Jumlah") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Deskripsi") }, modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            TextButton(onClick = {
                val tx = Transaction(
                    amount = amount.toDoubleOrNull() ?: 0.0,
                    type = type,
                    account_id = accountId,
                    category_id = categoryId.ifEmpty { null },
                    description = description.ifEmpty { null },
                    transaction_date = java.time.LocalDate.now().toString()
                )
                onSave(tx)
            }) { Text("Simpan") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Batal") } }
    )
}
