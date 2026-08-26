package com.moneymtracker.app.presentation.recurring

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
import com.moneymtracker.app.domain.model.RecurringTransaction
import com.moneymtracker.app.presentation.components.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class RecurringViewModel : ViewModel() {
    private val repo = SupabaseRepository()
    private val _recurring = MutableStateFlow<List<RecurringTransaction>>(emptyList())
    val recurring = _recurring.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            try { _recurring.value = repo.getRecurringTransactions() } catch (_: Exception) {}
        }
    }

    fun addRecurring(rt: RecurringTransaction) { viewModelScope.launch { repo.insertRecurring(rt); load() } }
    fun toggleActive(rt: RecurringTransaction) { viewModelScope.launch { repo.updateRecurring(rt.id, mapOf("is_active" to !rt.is_active)); load() } }
    fun deleteRecurring(id: String) { viewModelScope.launch { repo.deleteRecurring(id); load() } }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RecurringScreen(viewModel: RecurringViewModel = viewModel()) {
    val recurring by viewModel.recurring.collectAsState()
    var showDialog by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Transaksi Berulang", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            IconButton(onClick = { showDialog = true }) { Icon(Icons.Default.Add, "Tambah") }
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(recurring) { rt ->
                Card(modifier = Modifier.then(if (!rt.is_active) Modifier else Modifier)) {
                    Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Repeat, contentDescription = null, tint = if (rt.type == "income") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(rt.description ?: rt.categories?.name ?: "Berulang", fontWeight = FontWeight.Medium)
                            Text("${rt.frequency} · Berikutnya: ${rt.next_occurrence}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(
                                "${if (rt.type == "income") "+" else "-"}${formatCurrency(rt.amount)}",
                                color = if (rt.type == "income") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error,
                                fontWeight = FontWeight.Medium
                            )
                            Row {
                                TextButton(onClick = { viewModel.toggleActive(rt) }) { Text(if (rt.is_active) "Nonaktif" else "Aktif", style = MaterialTheme.typography.bodySmall) }
                                IconButton(onClick = { viewModel.deleteRecurring(rt.id) }, modifier = Modifier.size(24.dp)) { Icon(Icons.Default.Delete, "Hapus", modifier = Modifier.size(16.dp)) }
                            }
                        }
                    }
                }
            }
            if (recurring.isEmpty()) { item { EmptyState("Belum ada transaksi berulang") } }
        }
    }

    if (showDialog) {
        var amount by remember { mutableStateOf("") }
        var description by remember { mutableStateOf("") }
        var type by remember { mutableStateOf("expense") }
        AlertDialog(
            onDismissRequest = { showDialog = false },
            title = { Text("Tambah Transaksi Berulang") },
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
            confirmButton = { TextButton(onClick = {
                viewModel.addRecurring(RecurringTransaction(amount = amount.toDoubleOrNull() ?: 0.0, type = type, description = description.ifEmpty { null }, next_occurrence = java.time.LocalDate.now().toString()))
                showDialog = false
            }) { Text("Simpan") } },
            dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Batal") } }
        )
    }
}
