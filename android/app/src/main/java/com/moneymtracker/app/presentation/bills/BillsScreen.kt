package com.moneymtracker.app.presentation.bills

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
import com.moneymtracker.app.domain.model.Bill
import com.moneymtracker.app.presentation.components.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class BillsViewModel : ViewModel() {
    private val repo = SupabaseRepository()
    private val _bills = MutableStateFlow<List<Bill>>(emptyList())
    val bills = _bills.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            try { _bills.value = repo.getBills().sortedBy { it.due_date } } catch (_: Exception) {}
        }
    }

    fun addBill(bill: Bill) { viewModelScope.launch { repo.insertBill(bill); load() } }
    fun togglePaid(bill: Bill) { viewModelScope.launch { repo.updateBill(bill.id, mapOf("is_paid" to !bill.is_paid)); load() } }
    fun deleteBill(id: String) { viewModelScope.launch { repo.deleteBill(id); load() } }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BillsScreen(viewModel: BillsViewModel = viewModel()) {
    val bills by viewModel.bills.collectAsState()
    var showDialog by remember { mutableStateOf(false) }
    val sorted = bills.sortedWith(compareBy<Bill> { it.is_paid }.thenBy { it.due_date })

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Tagihan", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            IconButton(onClick = { showDialog = true }) { Icon(Icons.Default.Add, "Tambah") }
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(sorted) { bill ->
                val isOverdue = !bill.is_paid && bill.due_date < java.time.LocalDate.now().toString()
                Card(modifier = if (bill.is_paid) Modifier else Modifier) {
                    Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { viewModel.togglePaid(bill) }, modifier = Modifier.size(32.dp)) {
                            Icon(
                                if (bill.is_paid) Icons.Default.CheckCircle else Icons.Default.RadioButtonUnchecked,
                                contentDescription = "Toggle",
                                tint = if (bill.is_paid) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Column(Modifier.weight(1f)) {
                            Text(bill.name, fontWeight = FontWeight.Medium, color = if (bill.is_paid) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface)
                            Text("Jatuh tempo: ${bill.due_date} · ${bill.recurrence}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(formatCurrency(bill.amount), fontWeight = FontWeight.Medium)
                            IconButton(onClick = { viewModel.deleteBill(bill.id) }, modifier = Modifier.size(24.dp)) { Icon(Icons.Default.Delete, "Hapus", modifier = Modifier.size(16.dp)) }
                        }
                    }
                }
            }
            if (bills.isEmpty()) { item { EmptyState("Belum ada tagihan") } }
        }
    }

    if (showDialog) {
        var name by remember { mutableStateOf("") }
        var amount by remember { mutableStateOf("") }
        var dueDate by remember { mutableStateOf(java.time.LocalDate.now().toString()) }
        AlertDialog(
            onDismissRequest = { showDialog = false },
            title = { Text("Tambah Tagihan") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = amount, onValueChange = { amount = it }, label = { Text("Jumlah") }, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = { TextButton(onClick = { viewModel.addBill(Bill(name = name, amount = amount.toDoubleOrNull() ?: 0.0, due_date = dueDate)); showDialog = false }) { Text("Simpan") } },
            dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Batal") } }
        )
    }
}
