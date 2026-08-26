package com.moneymtracker.app

import android.content.Context
import androidx.work.*
import com.moneymtracker.app.data.remote.SupabaseRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit

class BillReminderWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        try {
            val repo = SupabaseRepository()
            val bills = repo.getBills()
            val today = java.time.LocalDate.now()

            bills.filter { !it.is_paid }.forEach { bill ->
                val dueDate = java.time.LocalDate.parse(bill.due_date)
                val daysUntilDue = java.time.temporal.ChronoUnit.DAYS.between(today, dueDate)

                if (daysUntilDue in 0..bill.reminder_days_before.toLong()) {
                    // In a real app, send notification here using NotificationManager
                    // or trigger a Supabase Edge Function to send FCM push notification
                }
            }
            Result.success()
        } catch (e: Exception) {
            Result.retry()
        }
    }

    companion object {
        fun schedule(context: Context) {
            val request = PeriodicWorkRequestBuilder<BillReminderWorker>(1, TimeUnit.DAYS)
                .setInitialDelay(1, TimeUnit.HOURS)
                .setConstraints(
                    Constraints.Builder()
                        .setRequiredNetworkType(NetworkType.CONNECTED)
                        .build()
                )
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                "bill_reminder",
                ExistingPeriodicWorkPolicy.KEEP,
                request
            )
        }
    }
}
