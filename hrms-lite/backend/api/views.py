from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import Employee, Attendance
from .serializers import EmployeeSerializer, AttendanceSerializer, AttendanceCreateSerializer


def success_response(data=None, message=None, status_code=status.HTTP_200_OK):
    payload = {'success': True}
    if message:
        payload['message'] = message
    if data is not None:
        payload['data'] = data
    return Response(payload, status=status_code)


def error_response(message, errors=None, status_code=status.HTTP_400_BAD_REQUEST):
    payload = {'success': False, 'error': {'message': message}}
    if errors:
        payload['error']['fields'] = errors
    return Response(payload, status=status_code)


# ── Dashboard ─────────────────────────────────────────────────────────────────

@api_view(['GET'])
def dashboard_summary(request):
    from django.utils import timezone
    import datetime

    total_employees = Employee.objects.count()
    departments = Employee.objects.values_list('department', flat=True)
    dept_counts = {}
    for dept in departments:
        dept_counts[dept] = dept_counts.get(dept, 0) + 1

    today = datetime.date.today()
    today_present = Attendance.objects.filter(date=today, status='Present').count()
    today_absent = Attendance.objects.filter(date=today, status='Absent').count()
    today_marked = today_present + today_absent

    # Last 7 days attendance trend
    trend = []
    for i in range(6, -1, -1):
        day = today - datetime.timedelta(days=i)
        present = Attendance.objects.filter(date=day, status='Present').count()
        absent = Attendance.objects.filter(date=day, status='Absent').count()
        trend.append({
            'date': str(day),
            'present': present,
            'absent': absent,
        })

    return success_response({
        'total_employees': total_employees,
        'departments': dept_counts,
        'today': {
            'date': str(today),
            'present': today_present,
            'absent': today_absent,
            'marked': today_marked,
            'unmarked': max(0, total_employees - today_marked),
        },
        'attendance_trend': trend,
    })


# ── Employees ─────────────────────────────────────────────────────────────────

@api_view(['GET', 'POST'])
def employee_list(request):
    if request.method == 'GET':
        dept = request.query_params.get('department')
        search = request.query_params.get('search', '').strip()

        qs = Employee.objects.all()
        if dept:
            qs = qs.filter(department=dept)
        if search:
            qs = qs.filter(full_name__icontains=search) | qs.filter(employee_id__icontains=search)

        serializer = EmployeeSerializer(qs, many=True)
        return success_response(serializer.data)

    # POST
    serializer = EmployeeSerializer(data=request.data)
    if serializer.is_valid():
        emp = serializer.save()
        return success_response(
            EmployeeSerializer(emp).data,
            message='Employee created successfully.',
            status_code=status.HTTP_201_CREATED
        )
    return error_response('Validation failed.', serializer.errors)


@api_view(['GET', 'PATCH', 'DELETE'])
def employee_detail(request, pk):
    employee = get_object_or_404(Employee, pk=pk)

    if request.method == 'GET':
        serializer = EmployeeSerializer(employee)
        return success_response(serializer.data)

    if request.method == 'PATCH':
        serializer = EmployeeSerializer(employee, data=request.data, partial=True)
        if serializer.is_valid():
            emp = serializer.save()
            return success_response(EmployeeSerializer(emp).data, 'Employee updated successfully.')
        return error_response('Validation failed.', serializer.errors)

    # DELETE
    name = employee.full_name
    employee.delete()
    return success_response(message=f'Employee "{name}" deleted successfully.')


# ── Attendance ────────────────────────────────────────────────────────────────

@api_view(['GET', 'POST'])
def attendance_list(request):
    if request.method == 'GET':
        employee_id = request.query_params.get('employee')
        date = request.query_params.get('date')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        att_status = request.query_params.get('status')

        qs = Attendance.objects.select_related('employee').all()

        if employee_id:
            qs = qs.filter(employee_id=employee_id)
        if date:
            qs = qs.filter(date=date)
        if start_date:
            qs = qs.filter(date__gte=start_date)
        if end_date:
            qs = qs.filter(date__lte=end_date)
        if att_status:
            qs = qs.filter(status=att_status)

        serializer = AttendanceSerializer(qs, many=True)
        return success_response(serializer.data)

    # POST
    serializer = AttendanceCreateSerializer(data=request.data)
    if serializer.is_valid():
        record = serializer.save()
        return success_response(
            AttendanceSerializer(record).data,
            message='Attendance marked successfully.',
            status_code=status.HTTP_201_CREATED
        )
    return error_response('Validation failed.', serializer.errors)


@api_view(['GET', 'PATCH', 'DELETE'])
def attendance_detail(request, pk):
    record = get_object_or_404(Attendance, pk=pk)

    if request.method == 'GET':
        return success_response(AttendanceSerializer(record).data)

    if request.method == 'PATCH':
        serializer = AttendanceCreateSerializer(record, data=request.data, partial=True)
        if serializer.is_valid():
            updated = serializer.save()
            return success_response(AttendanceSerializer(updated).data, 'Attendance updated.')
        return error_response('Validation failed.', serializer.errors)

    # DELETE
    record.delete()
    return success_response(message='Attendance record deleted.')


@api_view(['GET'])
def employee_attendance(request, pk):
    employee = get_object_or_404(Employee, pk=pk)
    qs = employee.attendance_records.all()

    date = request.query_params.get('date')
    start_date = request.query_params.get('start_date')
    end_date = request.query_params.get('end_date')
    att_status = request.query_params.get('status')

    if date:
        qs = qs.filter(date=date)
    if start_date:
        qs = qs.filter(date__gte=start_date)
    if end_date:
        qs = qs.filter(date__lte=end_date)
    if att_status:
        qs = qs.filter(status=att_status)

    serializer = AttendanceSerializer(qs, many=True)
    emp_data = EmployeeSerializer(employee).data
    return success_response({
        'employee': emp_data,
        'attendance': serializer.data,
    })
