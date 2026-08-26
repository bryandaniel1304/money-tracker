package com.moneymtracker.app.presentation.categories

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import com.moneymtracker.app.data.remote.SupabaseRepository
import com.moneymtracker.app.domain.model.Category
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class CategoriesViewModel : ViewModel() {
    private val repo = SupabaseRepository()
    private val _categories = MutableStateFlow<List<Category>>(emptyList())
    val categories = _categories.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            try { _categories.value = repo.getCategories() } catch (_: Exception) {}
        }
    }

    fun addCategory(cat: Category) {
        viewModelScope.launch { repo.insertCategory(cat); load() }
    }

    fun deleteCategory(id: String) {
        viewModelScope.launch { repo.deleteCategory(id); load() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CategoriesScreen(viewModel: CategoriesViewModel = viewModel()) {
    val categories by viewModel.categories.collectAsState()
    var showDialog by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Kategori", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            IconButton(onClick = { showDialog = true }) { Icon(Icons.Default.Add, "Tambah") }
        }

        val expenseCats = categories.filter { it.type == "expense" }
        val incomeCats = categories.filter { it.type == "income" }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (expenseCats.isNotEmpty()) {
                item { Text("Pengeluaran", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp)) }
                items(expenseCats) { cat -> CategoryItem(cat) { viewModel.deleteCategory(cat.id) } }
            }
            if (incomeCats.isNotEmpty()) {
                item { Text("Pemasukan", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp)) }
                items(incomeCats) { cat -> CategoryItem(cat) { viewModel.deleteCategory(cat.id) } }
            }
            if (categories.isEmpty()) { item { EmptyState("Belum ada kategori") } }
        }
    }

    if (showDialog) {
        var name by remember { mutableStateOf("") }
        var type by remember { mutableStateOf("expense") }
        var color by remember { mutableStateOf("#6366f1") }
        AlertDialog(
            onDismissRequest = { showDialog = false },
            title = { Text("Tambah Kategori") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama") }, modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(selected = type == "expense", onClick = { type = "expense" }, label = { Text("Pengeluaran") })
                        FilterChip(selected = type == "income", onClick = { type = "income" }, label = { Text("Pemasukan") })
                    }
                }
            },
            confirmButton = { TextButton(onClick = { viewModel.addCategory(Category(name = name, type = type, color = color)); showDialog = false }) { Text("Simpan") } },
            dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Batal") } }
        )
    }
}

@Composable
fun CategoryItem(category: Category, onDelete: () -> Unit) {
    Card {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(32.dp).clip(CircleShape).background(Color(android.graphics.Color.parseColor(category.color)).copy(alpha = 0.2f)))
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(category.name, fontWeight = FontWeight.Medium)
                if (category.is_default) Text("Default", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (!category.is_default) {
                IconButton(onClick = onDelete, modifier = Modifier.size(24.dp)) { Icon(Icons.Default.Delete, "Hapus", modifier = Modifier.size(16.dp)) }
            }
        }
    }
}
