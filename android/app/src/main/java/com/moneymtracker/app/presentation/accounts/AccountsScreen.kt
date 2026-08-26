package com.moneymtracker.app.presentation.accounts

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
import com.moneymtracker.app.domain.model.Account
import com.moneymtracker.app.presentation.components.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class AccountsViewModel : ViewModel() {
    private val repo = SupabaseRepository()
    private val _accounts = MutableStateFlow<List<Account>>(emptyList())
    val accounts = _accounts.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            try { _accounts.value = repo.getAccounts() } catch (_: Exception) {}
        }
    }

    fun addAccount(account: Account) {
        viewModelScope.launch { repo.insertAccount(account); load() }
    }

    fun deleteAccount(id: String) {
        viewModelScope.launch { repo.deleteAccount(id); load() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountsScreen(viewModel: AccountsViewModel = viewModel()) {
    val accounts by viewModel.accounts.collectAsState()
    var showDialog by remember { mutableStateOf(false) }
    val totalBalance = accounts.sumOf { it.balance }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Akun", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            IconButton(onClick = { showDialog = true }) { Icon(Icons.Default.Add, "Tambah") }
        }

        Card(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
            Column(Modifier.padding(16.dp)) {
                Text("Total Saldo", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(formatCurrency(totalBalance), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            }
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(accounts) { account ->
                Card {
                    Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.AccountBalance, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(account.name, fontWeight = FontWeight.Medium)
                            Text(account.type, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Text(formatCurrency(account.balance), fontWeight = FontWeight.Bold)
                        IconButton(onClick = { viewModel.deleteAccount(account.id) }, modifier = Modifier.size(24.dp)) {
                            Icon(Icons.Default.Delete, "Hapus", modifier = Modifier.size(16.dp))
                        }
                    }
                }
            }
            if (accounts.isEmpty()) { item { EmptyState("Belum ada akun") } }
        }
    }

    if (showDialog) {
        var name by remember { mutableStateOf("") }
        var type by remember { mutableStateOf("checking") }
        AlertDialog(
            onDismissRequest = { showDialog = false },
            title = { Text("Tambah Akun") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama") }, modifier = Modifier.fillMaxWidth())
                    var expanded by remember { mutableStateOf(false) }
                    ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }) {
                        OutlinedTextField(value = type, onValueChange = {}, readOnly = true, label = { Text("Tipe") }, trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) }, modifier = Modifier.menuAnchor().fillMaxWidth())
                        ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                            listOf("checking" to "Tabungan", "savings" to "Deposito", "cash" to "Tunai", "credit" to "Kartu Kredit", "ewallet" to "E-Wallet").forEach { (v, l) ->
                                DropdownMenuItem(text = { Text(l) }, onClick = { type = v; expanded = false })
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { viewModel.addAccount(Account(name = name, type = type)); showDialog = false }) { Text("Simpan") } },
            dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Batal") } }
        )
    }
}
