package com.moneymtracker.app.data.local

import android.content.Context
import androidx.room.*
import com.moneymtracker.app.domain.model.Transaction

@Dao
interface TransactionDao {
    @Query("SELECT * FROM cached_transactions ORDER BY transaction_date DESC")
    suspend fun getAll(): List<CachedTransaction>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(transactions: List<CachedTransaction>)

    @Query("DELETE FROM cached_transactions")
    suspend fun deleteAll()
}

@Entity(tableName = "cached_transactions")
data class CachedTransaction(
    @PrimaryKey val id: String,
    val user_id: String,
    val account_id: String,
    val category_id: String?,
    val type: String,
    val amount: Double,
    val description: String?,
    val transaction_date: String,
    val created_at: String,
    val category_name: String?,
    val account_name: String?
)

@Database(entities = [CachedTransaction::class], version = 1, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {
    abstract fun transactionDao(): TransactionDao

    companion object {
        @Volatile private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                Room.databaseBuilder(context.applicationContext, AppDatabase::class.java, "money_tracker.db")
                    .fallbackToDestructiveMigration()
                    .build().also { INSTANCE = it }
            }
        }
    }
}
