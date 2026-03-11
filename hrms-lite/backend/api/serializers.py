import re
from rest_framework import serializers
from .models import Employee, Attendance


class EmployeeSerializer(serializers.ModelSerializer):
    present_days = serializers.SerializerMethodField()
    total_records = serializers.SerializerMethodField()

    class Meta:
        model = Employee
        fields = [
            'id', 'employee_id', 'full_name', 'email',
            'department', 'created_at', 'present_days', 'total_records'
        ]
        read_only_fields = ['id', 'created_at']

    def get_present_days(self, obj):
        return obj.attendance_records.filter(status='Present').count()

    def get_total_records(self, obj):
        return obj.attendance_records.count()

    def validate_employee_id(self, value):
        value = value.strip().upper()
        if not re.match(r'^[A-Z0-9\-_]+$', value):
            raise serializers.ValidationError(
                "Employee ID can only contain letters, numbers, hyphens, and underscores."
            )
        # Check uniqueness on update (exclude self)
        qs = Employee.objects.filter(employee_id=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("An employee with this ID already exists.")
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        qs = Employee.objects.filter(email=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("An employee with this email already exists.")
        return value

    def validate_full_name(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError("Full name must be at least 2 characters.")
        return value


class AttendanceSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_id = serializers.CharField(source='employee.employee_id', read_only=True)
    department = serializers.CharField(source='employee.department', read_only=True)

    class Meta:
        model = Attendance
        fields = [
            'id', 'employee', 'employee_name', 'employee_id',
            'department', 'date', 'status', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']

    def validate(self, data):
        employee = data.get('employee', self.instance.employee if self.instance else None)
        date = data.get('date', self.instance.date if self.instance else None)

        if employee and date:
            qs = Attendance.objects.filter(employee=employee, date=date)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    f"Attendance for {employee.full_name} on {date} already exists."
                )
        return data


class AttendanceCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Attendance
        fields = ['employee', 'date', 'status']

    def validate(self, data):
        employee = data.get('employee')
        date = data.get('date')

        if employee and date:
            qs = Attendance.objects.filter(employee=employee, date=date)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    f"Attendance for {employee.full_name} on {date} is already recorded. Use PATCH to update."
                )
        return data

    def to_representation(self, instance):
        return AttendanceSerializer(instance).data
