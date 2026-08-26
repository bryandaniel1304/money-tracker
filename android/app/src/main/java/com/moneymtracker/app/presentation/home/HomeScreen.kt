package com.moneymtracker.app.presentation.home

import androidx.compose.foundation.clickable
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
import androidx.lifecycle.viewmodel.compose.viewModel
import com.moneymtracker.app.presentation.components.*
import com.moneymtracker.app.presentation.navigation.Screen

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(onNavigate: (String) -> Unit, viewModel: HomeViewModel = viewModel()) {
    val state by viewModel.state.collectAsState()

    if (state.isLoading) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Text("Dashboard", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        }

        item {
            StatCard("Total Saldo", formatCurrency(state.totalBalance))
        }

        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Card(Modifier.weight(1f)) {
                    Column(Modifier.padding(12.dp)) {
                        Text("Pemasukan", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(formatCurrency(state.monthIncome), color = Color(0xFF22C55E), fontWeight = FontWeight.Bold)
                    }
                }
                Card(Modifier.weight(1f)) {
                    Column(Modifier.padding(12.dp)) {
                        Text("Pengeluaran", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(formatCurrency(state.monthExpense), color = Color(0xFFEF4444), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        if (state.budgets.isNotEmpty()) {
            item { Text("Anggaran", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
            items(state.budgets) { budget ->
                val spent = state.transactions.filter { it.type == "expense" && it.category_id == budget.category_id }.sumOf { it.amount }
                val progress = (spent / budget.amount).coerceIn(0.0, 1.0).toFloat()
                Card {
                    Column(Modifier.padding(12.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(budget.categories?.name ?: "Total", fontWeight = FontWeight.Medium)
                            Text("${formatCurrency(spent)} / ${formatCurrency(budget.amount)}", style = MaterialTheme.typography.bodySmall)
                        }
                        Spacer(Modifier.height(8.dp))
                        ProgressIndicator(progress, Modifier.fillMaxWidth())
                    }
                }
            }
        }

        if (state.goals.isNotEmpty()) {
            item { Text("Target Tabungan", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
            items(state.goals) { goal ->
                val progress = (goal.current_amount / goal.target_amount).coerceIn(0.0, 1.0).toFloat()
                Card {
                    Column(Modifier.padding(12.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(goal.name, fontWeight = FontWeight.Medium)
                            Text("${(progress * 100).toInt()}%", style = MaterialTheme.typography.bodySmall)
                        }
                        Spacer(Modifier.height(8.dp))
                        ProgressIndicator(progress, Modifier.fillMaxWidth())
                        Text("${formatCurrency(goal.current_amount)} / ${formatCurrency(goal.target_amount)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }

        if (state.insights.isNotEmpty()) {
            item { Text("AI Insights", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
            items(state.insights) { insight ->
                Card {
                    Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        val color = when(insight.insight_type) {
                            "alert" -> Color(0xFFEF4444)
                            "anomaly" -> Color(0xFFF59E0B)
                            "trend" -> Color(0xFF3B82F6)
                            else -> Color(0xFF22C55E)
                        }
                        Surface(Modifier.size(32.dp), shape = MaterialTheme.shapes.small, color = color.copy(alpha = 0.1f)) {
                            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                                Text(insight.insight_type.first().uppercase(), color = color, fontWeight = FontWeight.Bold)
                            }
                        }
                        Spacer(Modifier.width(12.dp))
                        Text(insight.content, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                    }
                }
            }
        }
    }
}
