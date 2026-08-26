package com.moneymtracker.app.presentation.goals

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
import com.moneymtracker.app.domain.model.Goal
import com.moneymtracker.app.presentation.components.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class GoalsViewModel : ViewModel() {
    private val repo = SupabaseRepository()
    private val _goals = MutableStateFlow<List<Goal>>(emptyList())
    val goals = _goals.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            try { _goals.value = repo.getGoals() } catch (_: Exception) {}
        }
    }

    fun addGoal(goal: Goal) {
        viewModelScope.launch { repo.insertGoal(goal); load() }
    }

    fun addFunds(goal: Goal, amount: Double) {
        viewModelScope.launch {
            val newAmount = minOf(goal.target_amount, goal.current_amount + amount)
            repo.updateGoal(goal.id, mapOf("current_amount" to newAmount, "is_completed" to newAmount >= goal.target_amount))
            load()
        }
    }

    fun deleteGoal(id: String) {
        viewModelScope.launch { repo.deleteGoal(id); load() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GoalsScreen(viewModel: GoalsViewModel = viewModel()) {
    val goals by viewModel.goals.collectAsState()
    var showDialog by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Target Tabungan", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            IconButton(onClick = { showDialog = true }) { Icon(Icons.Default.Add, "Tambah") }
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(goals) { goal ->
                val progress = (goal.current_amount / goal.target_amount).coerceIn(0.0, 1.0).toFloat()
                Card {
                    Column(Modifier.padding(16.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Flag, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                Spacer(Modifier.width(8.dp))
                                Text(goal.name, fontWeight = FontWeight.Medium)
                                if (goal.is_completed) { Icon(Icons.Default.Check, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp)) }
                            }
                            Row {
                                TextButton(onClick = { viewModel.addFunds(goal, 50000) }) { Text("+50rb") }
                                IconButton(onClick = { viewModel.deleteGoal(goal.id) }, modifier = Modifier.size(24.dp)) { Icon(Icons.Default.Delete, "Hapus", modifier = Modifier.size(16.dp)) }
                            }
                        }
                        Spacer(Modifier.height(8.dp))
                        ProgressIndicator(progress, Modifier.fillMaxWidth())
                        Row(Modifier.fillMaxWidth().padding(top = 4.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(formatCurrency(goal.current_amount), style = MaterialTheme.typography.bodySmall)
                            Text("${formatCurrency(goal.target_amount)} (${(progress * 100).toInt()}%)", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
            if (goals.isEmpty()) { item { EmptyState("Belum ada target") } }
        }
    }

    if (showDialog) {
        var name by remember { mutableStateOf("") }
        var target by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showDialog = false },
            title = { Text("Tambah Target") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = target, onValueChange = { target = it }, label = { Text("Target Jumlah") }, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = { TextButton(onClick = { viewModel.addGoal(Goal(name = name, target_amount = target.toDoubleOrNull() ?: 0.0)); showDialog = false }) { Text("Simpan") } },
            dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Batal") } }
        )
    }
}
